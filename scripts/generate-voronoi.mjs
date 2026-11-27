#!/usr/bin/env node
/**
 * Generates a lightweight, mathematically seamless 800x800px toroidal Voronoi SVG
 * for FOLLERTVISIONS® light sections (#statement & #fotografia).
 *
 * Output: public/textures/voronoi.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'public', 'textures', 'voronoi.svg');

const SIZE = 800;
const COLS = 8;
const ROWS = 5; // 40 cells total

/** Deterministic PRNG (Mulberry32) so output is reproducible */
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

/** Sutherland-Hodgman half-plane clipping for perpendicular bisector (p, q) */
function clipPolyHalfplane(poly, px, py, qx, qy) {
  const dx = qx - px;
  const dy = qy - py;
  const rhs = 0.5 * (dx * dx + dy * dy);
  const val = (pt) => (pt[0] - px) * dx + (pt[1] - py) * dy - rhs;

  const out = [];
  const n = poly.length;
  if (!n) return out;

  for (let i = 0; i < n; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const va = val(a);
    const vb = val(b);
    const ina = va <= 1e-9;
    const inb = vb <= 1e-9;

    if (ina && inb) {
      out.push(b);
    } else if (ina && !inb) {
      const t = va / (va - vb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!ina && inb) {
      const t = va / (va - vb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }

  return out;
}

/** Computes exact 3x3 toroidal Voronoi polygon for each site */
function computeVoronoiCells(sites) {
  const tiled = [];
  for (const ox of [-SIZE, 0, SIZE]) {
    for (const oy of [-SIZE, 0, SIZE]) {
      for (const [sx, sy] of sites) {
        tiled.push([sx + ox, sy + oy]);
      }
    }
  }

  const maxDist2 = (SIZE * 0.85) ** 2;

  return sites.map(([px, py]) => {
    let poly = [
      [px - SIZE, py - SIZE],
      [px + SIZE, py - SIZE],
      [px + SIZE, py + SIZE],
      [px - SIZE, py + SIZE],
    ];

    const neighbors = [];
    for (const [qx, qy] of tiled) {
      if (qx === px && qy === py) continue;
      const d2 = (qx - px) ** 2 + (qy - py) ** 2;
      if (d2 < maxDist2) {
        neighbors.push([d2, qx, qy]);
      }
    }
    neighbors.sort((a, b) => a[0] - b[0]);

    for (const [, qx, qy] of neighbors) {
      poly = clipPolyHalfplane(poly, px, py, qx, qy);
    }
    return poly;
  });
}

function polygonCentroid(poly) {
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  const n = poly.length;

  for (let i = 0; i < n; i += 1) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % n];
    const cross = x0 * y1 - x1 * y0;
    a2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }

  if (Math.abs(a2) < 1e-6) return poly[0];
  return [mod(cx / (3 * a2), SIZE), mod(cy / (3 * a2), SIZE)];
}

/** Liang-Barsky segment clipping against [0, SIZE] x [0, SIZE] */
function clipSegmentToTile(x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;

  const checks = [
    [-dx, x0],
    [dx, SIZE - x0],
    [-dy, y0],
    [dy, SIZE - y0],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  const nx0 = x0 + t0 * dx;
  const ny0 = y0 + t0 * dy;
  const nx1 = x0 + t1 * dx;
  const ny1 = y0 + t1 * dy;

  if (Math.hypot(nx1 - nx0, ny1 - ny0) < 0.25) return null;
  return [nx0, ny0, nx1, ny1];
}

function generateVoronoiSvg() {
  const rand = createRng(20260420);
  const cw = SIZE / COLS;
  const ch = SIZE / ROWS;

  let sites = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const x = (c + 0.18 + 0.64 * rand()) * cw;
      const y = (r + 0.18 + 0.64 * rand()) * ch;
      sites.push([mod(x, SIZE), mod(y, SIZE)]);
    }
  }

  // One mild Lloyd relaxation step for organic crystalline balance without slivers
  let cells = computeVoronoiCells(sites);
  sites = sites.map(([sx, sy], idx) => {
    const [cx, cy] = polygonCentroid(cells[idx]);
    return [mod(0.55 * sx + 0.45 * cx, SIZE), mod(0.55 * sy + 0.45 * cy, SIZE)];
  });
  cells = computeVoronoiCells(sites);

  const uniqueEdges = new Map();

  for (const ox of [-SIZE, 0, SIZE]) {
    for (const oy of [-SIZE, 0, SIZE]) {
      for (const poly of cells) {
        const n = poly.length;
        for (let i = 0; i < n; i += 1) {
          const ax = poly[i][0] + ox;
          const ay = poly[i][1] + oy;
          const bx = poly[(i + 1) % n][0] + ox;
          const by = poly[(i + 1) % n][1] + oy;
          const clipped = clipSegmentToTile(ax, ay, bx, by);
          if (!clipped) continue;

          const p0 = [Number(clipped[0].toFixed(1)), Number(clipped[1].toFixed(1))];
          const p1 = [Number(clipped[2].toFixed(1)), Number(clipped[3].toFixed(1))];
          if (p0[0] === p1[0] && p0[1] === p1[1]) continue;

          const aLess = p0[0] < p1[0] || (p0[0] === p1[0] && p0[1] <= p1[1]);
          const first = aLess ? p0 : p1;
          const second = aLess ? p1 : p0;
          const key = `${first[0]},${first[1]}|${second[0]},${second[1]}`;
          if (!uniqueEdges.has(key)) {
            uniqueEdges.set(key, [first, second]);
          }
        }
      }
    }
  }

  const sortedEdges = Array.from(uniqueEdges.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, edge]) => edge);

  // Verify seamless border matching
  const leftY = [];
  const rightY = [];
  const topX = [];
  const bottomX = [];
  for (const [p0, p1] of sortedEdges) {
    for (const [x, y] of [p0, p1]) {
      if (x === 0) leftY.push(y);
      if (x === SIZE) rightY.push(y);
      if (y === 0) topX.push(x);
      if (y === SIZE) bottomX.push(x);
    }
  }
  leftY.sort((a, b) => a - b);
  rightY.sort((a, b) => a - b);
  topX.sort((a, b) => a - b);
  bottomX.sort((a, b) => a - b);

  const isSeamlessX = JSON.stringify(leftY) === JSON.stringify(rightY);
  const isSeamlessY = JSON.stringify(topX) === JSON.stringify(bottomX);
  if (!isSeamlessX || !isSeamlessY) {
    throw new Error('Voronoi tile boundary mismatch detected');
  }

  const pathData = sortedEdges
    .map(([p0, p1]) => `M${p0[0]} ${p0[1]}L${p1[0]} ${p1[1]}`)
    .join('');

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" aria-hidden="true">`,
    `  <path d="${pathData}" fill="none" stroke="#080808" stroke-width="1" stroke-linecap="square" vector-effect="non-scaling-stroke" />`,
    `</svg>`,
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, svg, 'utf8');

  const bytes = Buffer.byteLength(svg, 'utf8');
  console.log(
    `Generated ${path.relative(ROOT_DIR, OUTPUT_PATH)} (${sortedEdges.length} edges, ${bytes} bytes, seamlessX=${isSeamlessX}, seamlessY=${isSeamlessY})`
  );
}

generateVoronoiSvg();
