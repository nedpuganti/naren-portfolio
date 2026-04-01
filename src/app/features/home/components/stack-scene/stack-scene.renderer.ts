import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer
} from 'three';

export type StackTheme = 'light' | 'dark';

export interface StackCounts {
  apps: number;
  products: number;
  services: number;
  clusters: number;
}

/** One label per layer, pinned to a point in the scene and moved with it every frame. */
export interface StackLayerLabel {
  element: HTMLElement;
  /** Layer index: 0 cloud, 1 services, 2 products, 3 apps. */
  layer: number;
}

export interface StackSceneOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  labels: StackLayerLabel[];
  counts: StackCounts;
  theme: StackTheme;
  reducedMotion: boolean;
}

/** Layer heights (world units), bottom to top. */
const LAYER_Y = [0, 0.32, 2.5, 4.3];
const BUILD_SECONDS_PER_LAYER = 0.85;
const PULSES = 70;

const THEMES: Record<StackTheme, { edge: string; fill: string; pulse: string; line: number; fillAlpha: number; additive: boolean }> = {
  dark: { edge: '#c6f432', fill: '#c6f432', pulse: '#e9ffb0', line: 0.14, fillAlpha: 0.07, additive: true },
  light: { edge: '#3f6212', fill: '#84b014', pulse: '#3f6212', line: 0.22, fillAlpha: 0.12, additive: false }
};

const boxVertex = /* glsl */ `
  uniform float uBuild;
  uniform float uFocus;
  uniform float uFocusStrength;
  uniform float uTime;
  attribute vec3 aSize;
  attribute float aLayer;
  attribute float aSeed;
  varying vec3 vLocal;
  varying vec3 vSize;
  varying float vAppear;
  varying float vFocus;
  varying float vBlink;

  void main() {
    // Layers rise into place one after another, bottom first.
    float appear = clamp(uBuild - aLayer - aSeed * 0.5, 0.0, 1.0);
    appear = appear * appear * (3.0 - 2.0 * appear);

    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    world.y -= (1.0 - appear) * 1.4;

    vLocal = position * aSize;
    vSize = aSize;
    vAppear = appear;
    // Focus: the chosen layer stays bright, the others fade back.
    vFocus = abs(aLayer - uFocus) < 0.5 ? 1.0 : mix(1.0, 0.18, uFocusStrength);
    // Services blink now and then, like a pod reporting healthy.
    vBlink = aLayer == 1.0 ? pow(max(0.0, sin(uTime * 1.3 + aSeed * 40.0)), 24.0) : 0.0;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const boxFragment = /* glsl */ `
  uniform vec3 uEdge;
  uniform vec3 uFill;
  uniform float uFillAlpha;
  varying vec3 vLocal;
  varying vec3 vSize;
  varying float vAppear;
  varying float vFocus;
  varying float vBlink;

  void main() {
    // Distance to the nearest box edge, in world units, so lines stay thin on any size.
    vec3 d = vSize * 0.5 - abs(vLocal);
    float lo = min(d.x, min(d.y, d.z));
    float hi = max(d.x, max(d.y, d.z));
    float mid = d.x + d.y + d.z - lo - hi;
    float edge = 1.0 - smoothstep(0.0, 0.022, mid);

    vec3 color = mix(uFill, uEdge, edge);
    float alpha = mix(uFillAlpha + vBlink * 0.5, 0.95, edge);
    gl_FragColor = vec4(color, alpha * vAppear * vFocus);
  }
`;

const pulseVertex = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 64.0 * uPixelRatio / -mv.z;
    vAlpha = aAlpha;
  }
`;

const pulseFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float glow = pow(smoothstep(0.5, 0.0, d), 2.2);
    gl_FragColor = vec4(uColor, glow * vAlpha);
  }
`;

interface Pulse {
  path: [Vector3, Vector3, Vector3];
  progress: number;
  speed: number;
  /** Requests travel down from an app; responses travel back up. */
  up: boolean;
}

/**
 * A 3D model of the stack Naren ships: AWS and its EKS clusters at the bottom,
 * the services running on them, the products above, and the App Store apps on top.
 * Request pulses flow between the layers. Builds itself up when first scrolled into view.
 */
export class StackSceneRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(32, 1, 0.1, 200);
  private readonly model = new Group();
  private readonly boxMaterial: ShaderMaterial;
  private readonly lineMaterial: LineBasicMaterial;
  private readonly gridMaterial: LineBasicMaterial;
  private readonly pulseMaterial: ShaderMaterial;
  private readonly pulseGeometry = new BufferGeometry();
  private readonly disposables: Array<{ dispose(): void }> = [];

  private readonly appTops: Vector3[] = [];
  private readonly productCentres: Vector3[] = [];
  private readonly serviceTops: Vector3[] = [];
  private readonly pulses: Pulse[] = [];
  private readonly labelAnchors: Vector3[] = [];

  private build = 0;
  private building = false;
  private buildStartedAt?: number;
  private time = 0;
  private lastFrame = 0;
  private frameId = 0;
  private onScreen = false;
  private disposed = false;
  /** Layer the visitor is focused on (0 cloud … 3 apps), or null for all. */
  private focus: number | null = null;
  /** False until shaders are compiled; nothing is drawn before that. */
  private compiled = false;
  private readonly pointer = { x: 0, y: 0 };
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;
  private readonly projected = new Vector3();

  constructor(private readonly options: StackSceneOptions) {
    const { canvas, container, counts, reducedMotion } = options;

    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    this.boxMaterial = new ShaderMaterial({
      vertexShader: boxVertex,
      fragmentShader: boxFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uBuild: { value: 0 },
        uFocus: { value: -1 },
        uFocusStrength: { value: 0 },
        uTime: { value: 0 },
        uEdge: { value: new Color() },
        uFill: { value: new Color() },
        uFillAlpha: { value: 0.07 }
      }
    });
    this.lineMaterial = new LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    this.gridMaterial = new LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    this.pulseMaterial = new ShaderMaterial({
      vertexShader: pulseVertex,
      fragmentShader: pulseFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uColor: { value: new Color() }, uPixelRatio: { value: this.renderer.getPixelRatio() } }
    });
    this.disposables.push(this.boxMaterial, this.lineMaterial, this.gridMaterial, this.pulseMaterial, this.pulseGeometry);

    this.buildModel(counts);
    this.scene.add(this.model);
    this.setTheme(options.theme);
    this.resize();

    if (reducedMotion) {
      this.finishBuild();
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.onScreen = entry.isIntersecting;
        if (this.onScreen && !this.building && this.build === 0 && !reducedMotion) {
          this.building = true; // First time on screen: start assembling.
        }
        this.syncLoop();
      },
      { threshold: 0.25 }
    );
    this.intersectionObserver.observe(container);

    // `@defer (on viewport)` mounts this when it scrolls into view, so it's usually
    // already visible: start straight away instead of waiting for the observer's first report.
    const rect = container.getBoundingClientRect();
    if (!reducedMotion && rect.top < window.innerHeight && rect.bottom > 0) {
      this.onScreen = true;
      this.building = true;
    }

    document.addEventListener('visibilitychange', this.syncLoop);
    if (!reducedMotion) {
      container.addEventListener('pointermove', this.onPointerMove, { passive: true });
      container.addEventListener('pointerleave', this.onPointerLeave);
    }

    // Compile shaders in the background (parallel shader compile where supported) so
    // the GPU work doesn't block the page while it is starting up; draw once ready.
    const begin = () => {
      this.compiled = true;
      this.render();
      this.syncLoop();
    };
    this.renderer.compileAsync(this.scene, this.camera).then(begin, begin);
  }

  /** True once every layer has assembled. */
  get isBuilt(): boolean {
    return this.build >= 4;
  }

  /** Highlight one layer (0 cloud … 3 apps) and fade the rest, or pass null to show all. */
  setFocus(layer: number | null): void {
    this.focus = layer;
    const uniforms = this.boxMaterial.uniforms;
    if (layer !== null) {
      uniforms['uFocus'].value = layer;
    }
    // With the loop running the strength eases in tick(); otherwise jump straight there.
    if (this.options.reducedMotion || !this.onScreen) {
      uniforms['uFocusStrength'].value = layer === null ? 0 : 1;
      this.render();
    }
  }

  setTheme(theme: StackTheme): void {
    const palette = THEMES[theme];
    const uniforms = this.boxMaterial.uniforms;
    uniforms['uEdge'].value.set(palette.edge);
    uniforms['uFill'].value.set(palette.fill);
    uniforms['uFillAlpha'].value = palette.fillAlpha;
    this.boxMaterial.blending = palette.additive ? AdditiveBlending : NormalBlending;
    this.boxMaterial.needsUpdate = true;
    this.lineMaterial.color.set(palette.edge);
    this.gridMaterial.color.set(palette.edge);
    this.pulseMaterial.uniforms['uColor'].value.set(palette.pulse);
    this.pulseMaterial.blending = palette.additive ? AdditiveBlending : NormalBlending;
    this.pulseMaterial.needsUpdate = true;
    this.lineOpacity = palette.line;
    this.applyBuild();
    this.render();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', this.syncLoop);
    this.options.container.removeEventListener('pointermove', this.onPointerMove);
    this.options.container.removeEventListener('pointerleave', this.onPointerLeave);
    for (const item of this.disposables) {
      item.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private lineOpacity = 0.14;

  // ------------------------------------------------------------------ model

  private buildModel(counts: StackCounts): void {
    const boxes: Array<{ position: Vector3; size: Vector3; layer: number }> = [];

    // Layer 0: the AWS base and its EKS clusters.
    boxes.push({ position: new Vector3(0, LAYER_Y[0], 0), size: new Vector3(10.4, 0.06, 6.8), layer: 0 });
    const clusterSize = new Vector3(4.6, 0.14, 2.9);
    const clusterSpots = [
      [-2.45, -1.6],
      [2.45, -1.6],
      [-2.45, 1.6],
      [2.45, 1.6]
    ].slice(0, counts.clusters);
    for (const [x, z] of clusterSpots) {
      boxes.push({ position: new Vector3(x, LAYER_Y[0] + 0.12, z), size: clusterSize.clone(), layer: 0 });
    }

    // Layer 1: the services, spread across the clusters in a grid.
    const perCluster = Math.ceil(counts.services / Math.max(clusterSpots.length, 1));
    const cols = 7;
    for (let i = 0; i < counts.services; i++) {
      const cluster = Math.floor(i / perCluster);
      const slot = i % perCluster;
      const [cx, cz] = clusterSpots[cluster] ?? [0, 0];
      const x = cx + ((slot % cols) - (cols - 1) / 2) * 0.58;
      const z = cz + (Math.floor(slot / cols) - 1.5) * 0.62;
      const position = new Vector3(x, LAYER_Y[1], z);
      boxes.push({ position, size: new Vector3(0.32, 0.32, 0.32), layer: 1 });
      this.serviceTops.push(position.clone().setY(LAYER_Y[1] + 0.16));
    }

    // Layer 2: the products, floating tiles.
    const productCols = 5;
    for (let i = 0; i < counts.products; i++) {
      const x = ((i % productCols) - (productCols - 1) / 2) * 1.3;
      const z = (Math.floor(i / productCols) - (Math.ceil(counts.products / productCols) - 1) / 2) * 1.2;
      const position = new Vector3(x, LAYER_Y[2], z);
      boxes.push({ position, size: new Vector3(0.78, 0.1, 0.78), layer: 2 });
      this.productCentres.push(position);
    }

    // Layer 3: the App Store apps, standing phones.
    for (let i = 0; i < counts.apps; i++) {
      const x = (i - (counts.apps - 1) / 2) * 1.15;
      const position = new Vector3(x, LAYER_Y[3], 0);
      boxes.push({ position, size: new Vector3(0.46, 0.88, 0.07), layer: 3 });
      this.appTops.push(position.clone().setY(LAYER_Y[3] - 0.44));
    }

    // One instanced mesh draws every box.
    const geometry = new BoxGeometry(1, 1, 1);
    const mesh = new InstancedMesh(geometry, this.boxMaterial, boxes.length);
    const sizes = new Float32Array(boxes.length * 3);
    const layers = new Float32Array(boxes.length);
    const seeds = new Float32Array(boxes.length);
    const matrix = new Matrix4();
    boxes.forEach((box, index) => {
      matrix.makeScale(box.size.x, box.size.y, box.size.z).setPosition(box.position);
      mesh.setMatrixAt(index, matrix);
      sizes.set([box.size.x, box.size.y, box.size.z], index * 3);
      layers[index] = box.layer;
      const noise = Math.sin(index * 12.9898) * 43758.5453;
      seeds[index] = noise - Math.floor(noise); // stable 0–1 value per box
    });
    geometry.setAttribute('aSize', new InstancedBufferAttribute(sizes, 3));
    geometry.setAttribute('aLayer', new InstancedBufferAttribute(layers, 1));
    geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1));
    mesh.frustumCulled = false;
    this.model.add(mesh);
    this.disposables.push(geometry);

    // Faint grid on the AWS base.
    const grid: number[] = [];
    for (let x = -5; x <= 5.001; x += 0.5) grid.push(x, 0.035, -3.3, x, 0.035, 3.3);
    for (let z = -3.3; z <= 3.301; z += 0.55) grid.push(-5.2, 0.035, z, 5.2, 0.035, z);
    const gridGeometry = new BufferGeometry();
    gridGeometry.setAttribute('position', new BufferAttribute(new Float32Array(grid), 3));
    this.model.add(new LineSegments(gridGeometry, this.gridMaterial));
    this.disposables.push(gridGeometry);

    // Wiring: each app talks to a few products, each product to a few services.
    const wires: number[] = [];
    const pick = (list: Vector3[], seed: number) => list[Math.abs(Math.floor(Math.sin(seed) * 10000)) % list.length];
    this.appTops.forEach((app, a) => {
      for (let k = 0; k < 4; k++) {
        const product = pick(this.productCentres, a * 31 + k * 7 + 1);
        wires.push(app.x, app.y, app.z, product.x, product.y + 0.05, product.z);
      }
    });
    this.productCentres.forEach((product, p) => {
      for (let k = 0; k < 3; k++) {
        const service = pick(this.serviceTops, p * 17 + k * 5 + 3);
        wires.push(product.x, product.y - 0.05, product.z, service.x, service.y, service.z);
      }
    });
    const wireGeometry = new BufferGeometry();
    wireGeometry.setAttribute('position', new BufferAttribute(new Float32Array(wires), 3));
    this.model.add(new LineSegments(wireGeometry, this.lineMaterial));
    this.disposables.push(wireGeometry);

    // Request pulses.
    for (let i = 0; i < PULSES; i++) {
      this.pulses.push(this.newPulse(Math.random()));
    }
    this.pulseGeometry.setAttribute('position', new BufferAttribute(new Float32Array(PULSES * 3), 3));
    this.pulseGeometry.setAttribute('aAlpha', new BufferAttribute(new Float32Array(PULSES), 1));
    const pulsePoints = new Points(this.pulseGeometry, this.pulseMaterial);
    pulsePoints.frustumCulled = false;
    this.model.add(pulsePoints);

    // Label anchors: the right-hand edge of each layer.
    // Spread across different corners so the labels never overlap.
    this.labelAnchors.push(
      new Vector3(5.2, LAYER_Y[0], 3.4), // cloud: front-right corner of the base
      new Vector3(4.75, LAYER_Y[1] + 0.2, -1.6), // platform: back-right cluster
      new Vector3(3.25, LAYER_Y[2], 0), // products: right edge of the tiles
      new Vector3(((counts.apps - 1) / 2) * 1.15 + 0.3, LAYER_Y[3] + 0.2, 0) // apps: beside the last phone
    );
  }

  private newPulse(progress = 0): Pulse {
    const app = this.appTops[Math.floor(Math.random() * this.appTops.length)];
    const product = this.productCentres[Math.floor(Math.random() * this.productCentres.length)];
    const service = this.serviceTops[Math.floor(Math.random() * this.serviceTops.length)];
    return { path: [app, product, service], progress, speed: 0.22 + Math.random() * 0.25, up: Math.random() < 0.35 };
  }

  // -------------------------------------------------------------- animation

  private finishBuild(): void {
    this.build = 4;
    this.building = false;
    this.applyBuild();
    this.updatePulses(0);
  }

  private applyBuild(): void {
    this.boxMaterial.uniforms['uBuild'].value = this.build;
    const wiring = Math.min(Math.max(this.build - 3.3, 0) / 0.7, 1);
    this.lineMaterial.opacity = this.lineOpacity * wiring;
    this.gridMaterial.opacity = this.lineOpacity * 0.8 * Math.min(this.build, 1);
  }

  private updatePulses(dt: number): void {
    const positions = this.pulseGeometry.getAttribute('position') as BufferAttribute;
    const alphas = this.pulseGeometry.getAttribute('aAlpha') as BufferAttribute;
    const visible = this.build >= 4 ? 1 : 0;

    this.pulses.forEach((pulse, i) => {
      pulse.progress += dt * pulse.speed;
      if (pulse.progress >= 1) {
        Object.assign(pulse, this.newPulse());
      }
      // Two hops: app → product → service (or back up for a response).
      const t = pulse.up ? 1 - pulse.progress : pulse.progress;
      const [a, b, c] = pulse.path;
      const point = t < 0.5 ? this.projected.copy(a).lerp(b, t * 2) : this.projected.copy(b).lerp(c, (t - 0.5) * 2);
      positions.setXYZ(i, point.x, point.y, point.z);
      alphas.setX(i, visible * Math.sin(pulse.progress * Math.PI));
    });
    positions.needsUpdate = true;
    alphas.needsUpdate = true;
  }

  private readonly syncLoop = (): void => {
    if (!this.compiled) {
      return;
    }
    const run = !this.disposed && !this.options.reducedMotion && this.onScreen && document.visibilityState === 'visible';
    cancelAnimationFrame(this.frameId);
    if (run) {
      this.lastFrame = performance.now();
      this.frameId = requestAnimationFrame(this.tick);
    } else {
      this.render();
    }
  };

  private readonly tick = (now: number): void => {
    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;
    this.time += dt;

    if (this.building) {
      // Real elapsed time, not the capped frame step: the build takes the same
      // ~3.4s even on a device that only manages a few frames a second.
      this.buildStartedAt ??= now;
      this.build = Math.min((now - this.buildStartedAt) / 1000 / BUILD_SECONDS_PER_LAYER, 4);
      if (this.build >= 4) {
        this.building = false;
      }
      this.applyBuild();
    }
    this.boxMaterial.uniforms['uTime'].value = this.time;
    const focusUniforms = this.boxMaterial.uniforms;
    const focusTarget = this.focus === null ? 0 : 1;
    focusUniforms['uFocusStrength'].value += (focusTarget - focusUniforms['uFocusStrength'].value) * 0.12;
    this.updatePulses(dt);

    // Gentle sway, plus a turn toward the cursor.
    const targetY = Math.sin(this.time * 0.18) * 0.22 + this.pointer.x * 0.35;
    const targetX = this.pointer.y * 0.08;
    this.model.rotation.y += (targetY - this.model.rotation.y) * 0.05;
    this.model.rotation.x += (targetX - this.model.rotation.x) * 0.05;

    this.render();
    this.frameId = requestAnimationFrame(this.tick);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const rect = this.options.container.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };

  private readonly onPointerLeave = (): void => {
    this.pointer.x = 0;
    this.pointer.y = 0;
  };

  // ---------------------------------------------------------------- layout

  private resize(): void {
    const { container } = this.options;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const aspect = width / height;

    this.renderer.setSize(width, height, false);
    this.camera.aspect = aspect;
    // Three-quarter view from above; pull back on narrow screens so the whole stack fits.
    const distance = aspect >= 1.4 ? 21 : aspect >= 1 ? 24 : 27;
    // Narrow screens: slide the model left so the labels on its right still fit.
    this.model.position.x = aspect < 1 ? -1.9 : 0;
    const direction = new Vector3(0.62, 0.5, 0.78).normalize();
    this.camera.position.copy(direction.multiplyScalar(distance)).add(new Vector3(0, 1.0, 0));
    // Aim slightly low so the whole stack, base included, sits in the middle of the frame.
    this.camera.lookAt(0, 0.9, 0);
    this.camera.updateProjectionMatrix();
    this.pulseMaterial.uniforms['uPixelRatio'].value = this.renderer.getPixelRatio();
    this.render();
  }

  private render(): void {
    if (this.disposed || !this.compiled) {
      return;
    }
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
  }

  /** Move each HTML label to its layer's on-screen position; show it once the layer has built. */
  private placeLabels(): void {
    const width = this.options.container.clientWidth;
    const height = this.options.container.clientHeight;
    this.model.updateMatrixWorld();

    for (const label of this.options.labels) {
      const anchor = this.labelAnchors[label.layer];
      if (!anchor) continue;
      this.projected.copy(anchor).applyMatrix4(this.model.matrixWorld).project(this.camera);
      const x = (this.projected.x * 0.5 + 0.5) * width;
      const y = (-this.projected.y * 0.5 + 0.5) * height;
      label.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      label.element.classList.toggle('is-shown', this.build >= label.layer + 0.8);
    }
  }
}
