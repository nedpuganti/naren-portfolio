import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer
} from 'three';

import { FORMATIONS, scattered, seededRandom } from './formations';

export type SceneTheme = 'light' | 'dark';

export interface HeroSceneOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  theme: SceneTheme;
  reducedMotion: boolean;
  /**
   * Phones and touch devices: play the burst and one morph, then stop the animation loop
   * (a still frame, no ongoing GPU/battery use). Tapping the caption morphs once more.
   */
  settle: boolean;
  /** Called when the scene starts morphing toward a formation (for the caption). */
  onFormation: (index: number) => void;
}

const INTRO_SECONDS = 2.8;
const MORPH_SECONDS = 2.4;
const HOLD_SECONDS = 5.5;

const THEMES: Record<SceneTheme, { a: string; b: string; opacity: number; additive: boolean }> = {
  dark: { a: '#c6f432', b: '#eef6ff', opacity: 0.9, additive: true },
  light: { a: '#4d7c0f', b: '#1f2937', opacity: 0.6, additive: false }
};

const vertexShader = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseStrength;

  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aRandom;
  attribute float aScale;

  varying float vMix;
  varying float vGlow;
  varying float vDepth;

  void main() {
    // Each point leaves a little later than the last, so the morph ripples through.
    float t = clamp((uProgress - aRandom.x * 0.35) / 0.65, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    vec3 p = mix(aFrom, aTo, t);
    // Lift off into a swirl mid-flight, then settle.
    p += (aRandom - 0.5) * sin(t * 3.14159) * 1.4;
    // Slow breathing so the shape never looks frozen.
    p += 0.035 * vec3(
      sin(uTime * 0.9 + aRandom.y * 6.2831),
      cos(uTime * 0.7 + aRandom.z * 6.2831),
      sin(uTime * 0.8 + aRandom.x * 6.2831)
    );

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;

    // Push points away from the cursor (in screen space) and light them up.
    vec2 ndc = clip.xy / clip.w;
    vec2 delta = ndc - uMouse;
    float dist = length(delta * vec2(uAspect, 1.0));
    float push = smoothstep(0.32, 0.0, dist) * uMouseStrength;
    ndc += normalize(delta + 0.0001) * push * 0.07;
    clip.xy = ndc * clip.w;

    gl_Position = clip;
    gl_PointSize = uSize * aScale * uPixelRatio * (1.0 + push * 1.5) / -mv.z;

    vMix = aRandom.y;
    vGlow = push;
    vDepth = smoothstep(14.0, 5.0, -mv.z);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  varying float vMix;
  varying float vGlow;
  varying float vDepth;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = pow(smoothstep(0.5, 0.0, d), 1.7);
    vec3 color = mix(uColorA, uColorB, step(0.82, vMix));
    color = mix(color, vec3(1.0), vGlow * 0.55);
    gl_FragColor = vec4(color, alpha * uOpacity * (0.35 + 0.65 * vDepth) * (1.0 + vGlow));
  }
`;

/**
 * Particle field behind the home hero: points burst in, then morph between the
 * product, platform and cloud formations. Pauses when off screen or in a hidden
 * tab; renders a single still frame when the visitor prefers reduced motion.
 */
export class HeroSceneRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(40, 1, 0.1, 100);
  private readonly group = new Group();
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly from: BufferAttribute;
  private readonly to: BufferAttribute;
  private readonly formations: Float32Array[];

  private current = 0;
  private morphElapsed = 0;
  private morphSeconds = INTRO_SECONDS;
  private holdElapsed = 0;
  private time = 0;
  private lastFrame = 0;
  private frameId = 0;
  private onScreen = true;
  private disposed = false;
  /** Automatic morphs still to play after the intro (unlimited unless settling). */
  private autoMorphsLeft = Number.POSITIVE_INFINITY;
  /** True once a settling scene has stopped its loop. */
  private settled = false;
  /** False until shaders are compiled; nothing is drawn before that. */
  private compiled = false;

  private readonly pointer = { x: 0, y: 0, inside: false };
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;

  constructor(private readonly options: HeroSceneOptions) {
    const { canvas, container, reducedMotion } = options;
    const narrow = container.clientWidth < 760;
    const count = narrow ? 2600 : 6500;
    const random = seededRandom(11);
    this.autoMorphsLeft = options.settle ? 1 : Number.POSITIVE_INFINITY;

    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    this.formations = FORMATIONS.map((formation) => formation.build(count, random));

    const randoms = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      randoms[i * 3] = random();
      randoms[i * 3 + 1] = random();
      randoms[i * 3 + 2] = random();
      scales[i] = 0.45 + Math.pow(random(), 2.5) * 1.6;
    }

    const start = reducedMotion ? this.formations[0].slice() : scattered(count, random);
    this.from = new BufferAttribute(start, 3);
    this.to = new BufferAttribute(this.formations[0].slice(), 3);
    this.geometry.setAttribute('position', new BufferAttribute(this.formations[0].slice(), 3));
    this.geometry.setAttribute('aFrom', this.from);
    this.geometry.setAttribute('aTo', this.to);
    this.geometry.setAttribute('aRandom', new BufferAttribute(randoms, 3));
    this.geometry.setAttribute('aScale', new BufferAttribute(scales, 1));

    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uProgress: { value: reducedMotion ? 1 : 0 },
        uTime: { value: 0 },
        uSize: { value: 30 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uAspect: { value: 1 },
        uMouse: { value: new Vector2(10, 10) },
        uMouseStrength: { value: 0 },
        uColorA: { value: new Color() },
        uColorB: { value: new Color() },
        uOpacity: { value: 1 }
      }
    });

    const points = new Points(this.geometry, this.material);
    points.frustumCulled = false;
    this.group.add(points);
    this.group.rotation.x = 0.42;
    this.scene.add(this.group);

    this.setTheme(options.theme);
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.syncLoop();
    });
    this.intersectionObserver.observe(container);

    document.addEventListener('visibilitychange', this.syncLoop);
    if (!reducedMotion) {
      window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onPointerLeave);
    }

    options.onFormation(0);
    // Compile shaders in the background (parallel shader compile where supported) so
    // the GPU work doesn't block the page while it is starting up; draw once ready.
    const begin = () => {
      this.compiled = true;
      this.render();
      this.syncLoop();
    };
    this.renderer.compileAsync(this.scene, this.camera).then(begin, begin);
  }

  /** Morph to the next formation now (e.g. the caption was clicked). */
  next(): void {
    if (this.options.reducedMotion) {
      this.jumpTo((this.current + 1) % this.formations.length);
      return;
    }
    if (this.morphElapsed < this.morphSeconds) {
      return; // Still mid-morph: let it land first.
    }
    this.morphTo((this.current + 1) % this.formations.length);
    if (this.settled) {
      // A settled scene wakes up for this one morph, then settles again.
      this.settled = false;
      this.syncLoop();
    }
  }

  setTheme(theme: SceneTheme): void {
    const palette = THEMES[theme];
    this.material.uniforms['uColorA'].value.set(palette.a);
    this.material.uniforms['uColorB'].value.set(palette.b);
    this.material.uniforms['uOpacity'].value = palette.opacity;
    this.material.blending = palette.additive ? AdditiveBlending : NormalBlending;
    this.material.needsUpdate = true;
    this.render();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', this.syncLoop);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.documentElement.removeEventListener('pointerleave', this.onPointerLeave);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private morphTo(index: number): void {
    this.from.array.set(this.to.array as Float32Array);
    this.to.array.set(this.formations[index]);
    this.from.needsUpdate = true;
    this.to.needsUpdate = true;
    this.current = index;
    this.morphElapsed = 0;
    this.morphSeconds = MORPH_SECONDS;
    this.holdElapsed = 0;
    this.options.onFormation(index);
  }

  /** Reduced motion: swap shapes without animating. */
  private jumpTo(index: number): void {
    this.from.array.set(this.formations[index]);
    this.to.array.set(this.formations[index]);
    this.from.needsUpdate = true;
    this.to.needsUpdate = true;
    this.current = index;
    this.options.onFormation(index);
    this.render();
  }

  private readonly syncLoop = (): void => {
    if (!this.compiled) {
      return;
    }
    const shouldRun =
      !this.disposed && !this.settled && !this.options.reducedMotion && this.onScreen && document.visibilityState === 'visible';
    cancelAnimationFrame(this.frameId);
    if (shouldRun) {
      this.lastFrame = performance.now();
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private readonly tick = (now: number): void => {
    // Real time, capped at a quarter second so a stall doesn't skip a whole morph.
    // (The loop stops entirely while hidden, so a paused tab never fast-forwards.)
    const dt = Math.min((now - this.lastFrame) / 1000, 0.25);
    this.lastFrame = now;
    this.time += dt;

    if (this.morphElapsed < this.morphSeconds) {
      this.morphElapsed = Math.min(this.morphElapsed + dt, this.morphSeconds);
    } else {
      this.holdElapsed += dt;
      if (this.holdElapsed >= HOLD_SECONDS && this.autoMorphsLeft > 0) {
        this.autoMorphsLeft -= 1;
        this.morphTo((this.current + 1) % this.formations.length);
      }
    }

    const uniforms = this.material.uniforms;
    uniforms['uProgress'].value = this.morphElapsed / this.morphSeconds;
    uniforms['uTime'].value = this.time;

    // Ease the cursor so the ripple trails smoothly.
    const mouse = uniforms['uMouse'].value as Vector2;
    mouse.x += (this.pointer.x - mouse.x) * 0.12;
    mouse.y += (this.pointer.y - mouse.y) * 0.12;
    const targetStrength = this.pointer.inside ? 1 : 0;
    uniforms['uMouseStrength'].value += (targetStrength - uniforms['uMouseStrength'].value) * 0.06;

    // Slow spin, plus a tilt toward the cursor.
    this.group.rotation.y += dt * 0.08;
    const tiltX = 0.42 + (this.pointer.inside ? -this.pointer.y * 0.12 : 0);
    const tiltZ = this.pointer.inside ? this.pointer.x * 0.06 : 0;
    this.group.rotation.x += (tiltX - this.group.rotation.x) * 0.04;
    this.group.rotation.z += (tiltZ - this.group.rotation.z) * 0.04;

    this.render();

    // Settling (phones): once the last automatic morph has landed, stop the loop for good.
    if (this.options.settle && this.autoMorphsLeft === 0 && this.morphElapsed >= this.morphSeconds) {
      this.settled = true;
      return;
    }
    this.frameId = requestAnimationFrame(this.tick);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const rect = this.options.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointer.inside = x >= -1 && x <= 1 && y >= -1 && y <= 1;
    this.pointer.x = x;
    this.pointer.y = y;
  };

  private readonly onPointerLeave = (): void => {
    this.pointer.inside = false;
  };

  private resize(): void {
    const { container } = this.options;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const aspect = width / height;

    this.renderer.setSize(width, height, false);
    this.camera.aspect = aspect;
    // Wide screens: sit to the right, around the assistant card. Narrow: centred and further back.
    const wide = aspect > 1.25;
    this.camera.position.set(0, 0, wide ? 9.5 : 12.5);
    this.group.position.set(wide ? 2.4 : 0, wide ? 0 : 1.2, 0);
    // Big enough on wide screens to spill past the assistant card's edges.
    this.group.scale.setScalar(wide ? 1.3 : 1);
    this.camera.updateProjectionMatrix();
    this.material.uniforms['uAspect'].value = aspect;
    this.render();
  }

  private render(): void {
    if (!this.disposed && this.compiled) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
