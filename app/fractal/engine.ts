/*
 * fractal-stack, ported to the browser at toy scale. Same pipeline as compute.cu + colorize.c:
 * probe run → percentile window → chaos-game orbits into N (hits) and S (color sum) histograms →
 * log-density colorize each layer → additive superpose. The "GPU" in the terminal is theatre;
 * the picture is really computed here, on the CPU, at 512² instead of 2048².
 */

export type Variation = "linear" | "sinusoidal" | "spherical" | "swirl";

export interface Transform {
  weight: number;
  color: number;
  coefs: [number, number, number, number, number, number]; // x1 x2 x3 y1 y2 y3
  variation: Variation;
}

export interface Layer {
  dmap: string;
  renderCfg: string;
  weight: number;
  c1: string; // hex, no #
  c2: string;
  transforms: Transform[];
}

export interface Preset {
  name: string;
  blurb: string;
  background: string;
  layers: Layer[];
}

export const HIST_LEN = 512;
const HIST_BINS = HIST_LEN * HIST_LEN;
const WARMUP = 20;
const PROBE_THREADS = 256;
const PROBE_ITERS = 64;
export const ORBIT_ITERS = HIST_BINS * 10; // ~10 hits/bin; the CUDA version aims for 100

// xorshift32, as in the kernels
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return (s >>> 8) / 16777216;
  };
}

function step(ts: Transform[], total: number, r: number, p: { x: number; y: number; c: number }) {
  // weighted pick, same walk as render_orbit
  let rem = total, j = 0;
  const pick = r * total;
  for (; j < ts.length - 1; j++) {
    rem -= ts[j].weight;
    if (pick >= rem) break;
  }
  const t = ts[j];
  const [a, b, c, d, e, f] = t.coefs;
  const u = a * p.x + b * p.y + c;
  const v = d * p.x + e * p.y + f;
  switch (t.variation) {
    case "sinusoidal": p.x = Math.sin(u); p.y = Math.sin(v); break;
    case "spherical": { const r2 = u * u + v * v + 1e-9; p.x = u / r2; p.y = v / r2; break; }
    case "swirl": { const r2 = u * u + v * v, sr = Math.sin(r2), cr = Math.cos(r2); p.x = u * sr - v * cr; p.y = u * cr + v * sr; break; }
    default: p.x = u; p.y = v;
  }
  p.c = 0.5 * (p.c + t.color);
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { p.x = 0; p.y = 0; }
}

export interface Window { xMin: number; yMin: number; scale: number; range: number }

// render_probe + set_window
export function probe(ts: Transform[], seed: number): Window {
  const active = ts.filter((t) => t.weight > 0);
  const total = active.reduce((s, t) => s + t.weight, 0);
  const xs = new Float64Array(PROBE_THREADS * PROBE_ITERS);
  const ys = new Float64Array(PROBE_THREADS * PROBE_ITERS);
  for (let th = 0; th < PROBE_THREADS; th++) {
    const r = rng(seed * 1024 + th);
    const p = { x: 0, y: 0, c: 0.5 };
    for (let i = 0; i < PROBE_ITERS + WARMUP; i++) {
      step(active, total, r(), p);
      if (i < WARMUP) continue;
      const k = th * PROBE_ITERS + i - WARMUP;
      xs[k] = p.x; ys[k] = p.y;
    }
  }
  xs.sort(); ys.sort();
  const n = xs.length, cut = Math.floor(n / 200);
  const x0 = xs[cut], x1 = xs[n - 1 - cut], y0 = ys[cut], y1 = ys[n - 1 - cut];
  let range = 1.05 * Math.max(x1 - x0, y1 - y0);
  if (!(range > 0)) range = 1;
  return { xMin: 0.5 * (x0 + x1 - range), yMin: 0.5 * (y0 + y1 - range), scale: HIST_LEN / range, range };
}

// render_orbit, run in slices so the terminal's progress bar can drive it
export class LayerRender {
  N = new Uint32Array(HIST_BINS);
  S = new Float64Array(HIST_BINS);
  done = 0;
  private ts: Transform[];
  private total: number;
  private r: () => number;
  private p = { x: 0, y: 0, c: 0.5 };
  private warm = 0;
  private win: Window;

  constructor(transforms: Transform[], win: Window, seed: number) {
    this.win = win;
    this.ts = transforms.filter((t) => t.weight > 0);
    this.total = this.ts.reduce((s, t) => s + t.weight, 0);
    this.r = rng(seed);
  }

  run(iters: number) {
    const { N, S, ts, total, r, p, win } = this;
    const end = Math.min(ORBIT_ITERS, this.done + iters);
    for (; this.done < end; this.done++) {
      step(ts, total, r(), p);
      // restart the orbit now and then, like many short GPU threads instead of one long one
      if ((this.done & 4095) === 0) { p.x = r() * 2 - 1; p.y = r() * 2 - 1; this.warm = 0; }
      if (this.warm < WARMUP) { this.warm++; continue; }
      const col = Math.floor((p.x - win.xMin) * win.scale);
      const row = Math.floor((p.y - win.yMin) * win.scale);
      if (col >= 0 && col < HIST_LEN && row >= 0 && row < HIST_LEN) {
        const i = row * HIST_LEN + col;
        N[i]++;
        S[i] += p.c * 255;
      }
    }
    return this.done / ORBIT_ITERS;
  }
}

const hex = (h: string) => { const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// colorize_layer + superpose_layers
export function colorize(preset: Preset, renders: LayerRender[]): ImageData {
  const out = new Uint8ClampedArray(HIST_BINS * 4);
  const acc = new Float64Array(HIST_BINS * 3);
  const bg = hex(preset.background);
  const wTotal = preset.layers.reduce((s, l) => s + l.weight, 0) || 1;
  preset.layers.forEach((layer, li) => {
    const { N, S } = renders[li];
    const w = layer.weight / wTotal;
    const c1 = hex(layer.c1), c2 = hex(layer.c2);
    let nMax = 0;
    for (let i = 0; i < HIST_BINS; i++) if (N[i] > nMax) nMax = N[i];
    const logMax = Math.log(1 + nMax);
    for (let i = 0; i < HIST_BINS; i++) {
      const n = N[i];
      for (let k = 0; k < 3; k++) {
        let v = bg[k];
        if (n > 0) {
          const cBar = S[i] / (255 * n);
          const C = (1 - cBar) * c1[k] + cBar * c2[k];
          const a = Math.log(1 + n) / logMax;
          v = (1 - a) * bg[k] + a * C;
        }
        acc[i * 3 + k] += Math.floor(v * w);
      }
    }
  });
  for (let i = 0; i < HIST_BINS; i++) {
    out[i * 4] = Math.min(255, acc[i * 3]);
    out[i * 4 + 1] = Math.min(255, acc[i * 3 + 1]);
    out[i * 4 + 2] = Math.min(255, acc[i * 3 + 2]);
    out[i * 4 + 3] = 255;
  }
  return new ImageData(out, HIST_LEN, HIST_LEN);
}

// ---- presets: the demo configs from the fractal-stack repo ----

const T = (weight: number, color: number, coefs: Transform["coefs"], variation: Variation = "linear"): Transform =>
  ({ weight, color, coefs, variation });

const demo1 = [
  T(0.5, 0.1, [0.32, 0.75, 0.57, -0.75, 0.32, -0.17], "swirl"),
  T(0.5, 0.9, [0.63, 0.03, -0.63, -0.03, 0.63, -0.68]),
];
const demo2 = [
  T(0.5, 0.1, [0.76, 0.44, -0.14, -0.44, 0.76, 0.14], "swirl"),
  T(0.5, 0.9, [0.81, 0.19, 0.78, -0.19, 0.81, -0.79]),
];
const demo3 = [
  T(0.75, 0.1, [0.42, -0.74, -0.09, 0.74, 0.42, -0.1]),
  T(0.25, 0.9, [0.83, -0.33, 0.51, 0.33, 0.83, 0.2], "swirl"),
  T(0.05, 0.5, [-0.03, 0.2, 0.19, -0.2, -0.03, -0.11]),
];
const demo4 = [
  T(0.4, 0.5, [1, 0, 1, 0, 0.3, 0.5]),
  T(0.3, 0.6, [0.3, 0.3, 0.4, 0, 0.5, 0], "sinusoidal"),
  T(0.45, 0.1, [0.7, 0.3, 0.1, 0.2, 0, 0], "sinusoidal"),
  T(0.15, 0.3, [0.2, 0.2, 0, 0.1, 0, 0.3], "spherical"),
  T(0.2, 0.4, [0.3, 0.2, 0.15, 0.2, 0.25, 0.1], "swirl"),
];

export const presets: Preset[] = [
  {
    name: "demo",
    blurb: "three swirl/linear layers stacked on white",
    background: "ffffff",
    layers: [
      { dmap: "demo-1.dmap", renderCfg: "demo-1.txt", weight: 0.7, c1: "3000a0", c2: "e00060", transforms: demo1 },
      { dmap: "demo-2.dmap", renderCfg: "demo-2.txt", weight: 0.4, c1: "0060d0", c2: "ff6000", transforms: demo2 },
      { dmap: "demo-3.dmap", renderCfg: "demo-3.txt", weight: 0.1, c1: "6000ff", c2: "00a0c0", transforms: demo3 },
    ],
  },
  {
    name: "tidepool",
    blurb: "one layer, all four variations at once",
    background: "ffffff",
    layers: [
      { dmap: "tidepool-1.dmap", renderCfg: "demo-4.txt", weight: 0.3, c1: "3043d1", c2: "1cc7c1", transforms: demo4 },
    ],
  },
  {
    name: "ember",
    blurb: "the demo layers re-lit in warm tones on black",
    background: "000000",
    layers: [
      { dmap: "ember-1.dmap", renderCfg: "demo-1.txt", weight: 0.6, c1: "f0a202", c2: "d95d39", transforms: demo1 },
      { dmap: "ember-2.dmap", renderCfg: "demo-3.txt", weight: 0.25, c1: "455959", c2: "7b9e89", transforms: demo3 },
      { dmap: "ember-3.dmap", renderCfg: "demo-2.txt", weight: 0.15, c1: "7b9e89", c2: "ffffff", transforms: demo2 },
    ],
  },
];
