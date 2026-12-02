// The Harbor Kart Rush circuit: a closed waypoint loop (long harbor straight, a tight
// hairpin, then an S-curve back to the start) smoothed with a Catmull-Rom spline and
// sampled into a dense centerline with normals, cumulative length and curvature.
import { TRACK } from './config.js';

const WAYPOINTS = [
  [0, 0], [420, -30], [820, 10], [1080, 130], [1120, 330], [950, 460],
  [700, 420], [560, 560], [620, 780], [880, 900], [860, 1140], [560, 1250],
  [250, 1180], [180, 950], [330, 790], [240, 580], [60, 430], [-60, 210],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const raw = [];
  const n = WAYPOINTS.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = WAYPOINTS[(i - 1 + n) % n];
    const p1 = WAYPOINTS[i];
    const p2 = WAYPOINTS[(i + 1) % n];
    const p3 = WAYPOINTS[(i + 2) % n];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(6, Math.round(segLen / TRACK.sampleStep));
    for (let s = 0; s < steps; s += 1) raw.push(catmullRom(p0, p1, p2, p3, s / steps));
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const seg = Math.hypot(dx, dy) || 1;
    samples.push({ x: a[0], y: a[1], tx: dx / seg, ty: dy / seg, nx: -dy / seg, ny: dx / seg, s: length });
    length += seg;
  }
  // Rotate the loop so sample 0 (the start line) sits mid-way down the long
  // harbor straight, with the grid slots stretching back along the straight.
  let startIdx = 0;
  let startDist = Infinity;
  for (let i = 0; i < samples.length; i += 1) {
    const d = (samples[i].x - 620) ** 2 + (samples[i].y - 0) ** 2;
    if (d < startDist) { startDist = d; startIdx = i; }
  }
  const rotated = samples.slice(startIdx).concat(samples.slice(0, startIdx));
  samples.length = 0;
  samples.push(...rotated);
  length = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.s = length;
    length += Math.hypot(b.x - a.x, b.y - a.y) || 1;
  }
  for (let i = 0; i < samples.length; i += 1) {
    const prev = samples[(i - 3 + samples.length) % samples.length];
    const next = samples[(i + 3) % samples.length];
    samples[i].curvature = Math.abs(Math.atan2(next.ty, next.tx) - Math.atan2(prev.ty, prev.tx));
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of samples) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
  }
  return { samples, length, bounds: { minX, minY, maxX, maxY }, halfWidth: TRACK.halfWidth };
}

/** Nearest centerline sample near a hint index (windowed search, wraps around). */
export function nearestSample(track, x, y, hint) {
  const n = track.samples.length;
  let best = hint % n;
  let bestDist = Infinity;
  for (let k = -40; k <= 60; k += 1) {
    const i = ((hint + k) % n + n) % n;
    const p = track.samples[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestDist), sample: track.samples[best] };
}

/** Point on the centerline `ahead` pixels past sample index, offset sideways by `lateral`. */
export function pointAhead(track, index, ahead, lateral) {
  const n = track.samples.length;
  const steps = Math.max(1, Math.round(ahead / TRACK.sampleStep));
  const p = track.samples[((index + steps) % n + n) % n];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, sample: p };
}

/** Worst curvature within `ahead` pixels past sample index (for braking points). */
export function curvatureAhead(track, index, ahead) {
  const n = track.samples.length;
  const steps = Math.max(2, Math.round(ahead / TRACK.sampleStep));
  let worst = 0;
  for (let k = 2; k < steps; k += 1) {
    const c = track.samples[((index + k) % n + n) % n].curvature;
    if (c > worst) worst = c;
  }
  return worst;
}

export function gridSlot(track, slot) {
  const start = track.samples[0];
  const back = 30 + Math.floor(slot / 2) * 44;
  const side = slot % 2 === 0 ? -34 : 34;
  return {
    x: start.x - start.tx * back + start.nx * side,
    y: start.y - start.ty * back + start.ny * side,
    heading: Math.atan2(start.ty, start.tx),
    sampleIndex: 0,
  };
}
