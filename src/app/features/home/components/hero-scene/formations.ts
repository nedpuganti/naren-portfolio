/**
 * Point formations for the hero scene. Each returns `count` xyz triples in a
 * Float32Array, roughly centred on the origin and about 3 units across.
 * They mirror the headline: the product, the platform, and the cloud it runs on.
 */

export interface Formation {
  /** Shown in the caption: what this shape stands for. */
  label: string;
  detail: string;
  build: (count: number, random: () => number) => Float32Array;
}

/** Deterministic random numbers, so the scene looks the same on every load. */
export function seededRandom(seed = 7): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** The product: a swirling galaxy of apps and dashboards. */
function galaxy(count: number, random: () => number): Float32Array {
  const points = new Float32Array(count * 3);
  const branches = 4;
  const radius = 3.1;

  for (let i = 0; i < count; i++) {
    const r = Math.pow(random(), 1.4) * radius;
    const branch = ((i % branches) / branches) * Math.PI * 2;
    const spin = r * 1.15;
    const scatter = () => Math.pow(random(), 3) * (random() < 0.5 ? 1 : -1) * 0.45 * (r + 0.2);

    points[i * 3] = Math.cos(branch + spin) * r + scatter();
    points[i * 3 + 1] = scatter() * 0.35;
    points[i * 3 + 2] = Math.sin(branch + spin) * r + scatter();
  }

  return points;
}

/** The platform: small cubes on a lattice, like services on a cluster. */
function cluster(count: number, random: () => number): Float32Array {
  const points = new Float32Array(count * 3);
  const services = 107;
  const cols = 6;
  const layers = 3;
  const rows = 6;
  const spacing = 0.78;
  const size = 0.24;

  for (let i = 0; i < count; i++) {
    const service = i % services;
    const x = service % cols;
    const z = Math.floor(service / cols) % rows;
    const y = Math.floor(service / (cols * rows)) % layers;

    // A point on the surface of the service's cube.
    const face = Math.floor(random() * 6);
    const u = (random() - 0.5) * size;
    const v = (random() - 0.5) * size;
    const half = size / 2;
    const local =
      face === 0 ? [half, u, v] : face === 1 ? [-half, u, v] : face === 2 ? [u, half, v] : face === 3 ? [u, -half, v] : face === 4 ? [u, v, half] : [u, v, -half];

    points[i * 3] = (x - (cols - 1) / 2) * spacing + local[0];
    points[i * 3 + 1] = (y - (layers - 1) / 2) * spacing + local[1];
    points[i * 3 + 2] = (z - (rows - 1) / 2) * spacing + local[2];
  }

  return points;
}

/** The cloud: a globe of points with two orbiting rings. */
function globe(count: number, random: () => number): Float32Array {
  const points = new Float32Array(count * 3);
  const radius = 2.1;
  const sphereCount = Math.floor(count * 0.78);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    if (i < sphereCount) {
      // Fibonacci sphere: evenly spread points.
      const y = 1 - (i / (sphereCount - 1)) * 2;
      const ring = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const jitter = 1 + (random() - 0.5) * 0.03;
      points[i * 3] = Math.cos(theta) * ring * radius * jitter;
      points[i * 3 + 1] = y * radius * jitter;
      points[i * 3 + 2] = Math.sin(theta) * ring * radius * jitter;
    } else {
      const tilt = i % 2 === 0 ? 0.45 : -0.9;
      const angle = random() * Math.PI * 2;
      const orbit = radius * (i % 2 === 0 ? 1.45 : 1.7) + (random() - 0.5) * 0.08;
      const x = Math.cos(angle) * orbit;
      const z = Math.sin(angle) * orbit;
      points[i * 3] = x;
      points[i * 3 + 1] = z * Math.sin(tilt);
      points[i * 3 + 2] = z * Math.cos(tilt);
    }
  }

  return points;
}

/** Captions describe each shape; no counts of today's setup. */
export const FORMATIONS: Formation[] = [
  { label: 'the product', detail: 'apps · dashboards · portals', build: galaxy },
  { label: 'the platform', detail: 'services on Kubernetes', build: cluster },
  { label: 'the cloud', detail: 'AWS · GitOps · observability', build: globe }
];

/** Scattered start positions for the opening burst. */
export function scattered(count: number, random: () => number): Float32Array {
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 6 + random() * 6;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    points[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    points[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    points[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  return points;
}
