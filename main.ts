// Cutest Cat Photo Contest — entry program (Node 22, stdlib only, no network).
// Draws an original vector-style illustration of an orange tabby kitten
// batting a red yarn ball, and writes it deterministically to /output/entry.png.
// No randomness, no time, no external input: the same PNG bytes every run.

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 4); // opaque RGBA, alpha always 255

type RGB = [number, number, number];

function px(x: number, y: number, c: RGB, a = 1): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const o = (iy * W + ix) * 4;
  if (a >= 1) {
    buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; buf[o + 3] = 255;
  } else {
    buf[o] = Math.round(c[0] * a + buf[o] * (1 - a));
    buf[o + 1] = Math.round(c[1] * a + buf[o + 1] * (1 - a));
    buf[o + 2] = Math.round(c[2] * a + buf[o + 2] * (1 - a));
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(H - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    const dy = (y - cy) / ry;
    const dx = Math.sqrt(Math.max(0, 1 - dy * dy)) * rx;
    for (let x = Math.max(x0, Math.ceil(cx - dx)); x <= Math.min(x1, Math.floor(cx + dx)); x++) {
      px(x, y, c, a);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  ellipse(cx, cy, r, r, c, a);
}

function polygon(points: Array<[number, number]>, c: RGB, a = 1): void {
  // Even-odd scanline fill.
  let minY = H - 1, maxY = 0;
  for (const [, y] of points) { minY = Math.min(minY, Math.floor(y)); maxY = Math.max(maxY, Math.ceil(y)); }
  minY = Math.max(0, minY); maxY = Math.min(H - 1, maxY);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W - 1, Math.floor(xs[k + 1])); x++) px(x, y, c, a);
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, a = 1): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c, a);
  }
}

function quadBezier(p0: [number, number], p1: [number, number], p2: [number, number], w: number, c: RGB, a = 1): void {
  const len = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]) + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const steps = Math.max(8, Math.ceil(len * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
    const y = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
    circle(x, y, w / 2, c, a);
  }
}

function star4(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  polygon([[cx, cy - r], [cx + r * 0.22, cy - r * 0.22], [cx + r, cy], [cx + r * 0.22, cy + r * 0.22], [cx, cy + r], [cx - r * 0.22, cy + r * 0.22], [cx - r, cy], [cx - r * 0.22, cy - r * 0.22]], c, a);
}

// ---- palette ----
const CREAM: RGB = [255, 243, 221];
const ORANGE: RGB = [246, 169, 92];
const ORANGE_DARK: RGB = [217, 123, 46];
const ORANGE_DEEP: RGB = [190, 96, 28];
const PINK: RGB = [244, 140, 150];
const PINK_SOFT: RGB = [250, 178, 186];
const BROWN: RGB = [122, 82, 48];
const RED: RGB = [221, 75, 56];
const RED_DARK: RGB = [179, 46, 34];
const GOLD: RGB = [255, 217, 77];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [40, 26, 18];
const AMBER: RGB = [232, 161, 58];
const GREEN: RGB = [127, 176, 105];

// ---- background: warm vertical gradient + soft glow ----
for (let y = 0; y < H; y++) {
  const t = y / (H - 1);
  const r = Math.round(255 - 8 * t);
  const g = Math.round(246 - 32 * t);
  const b = Math.round(227 - 44 * t);
  for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - 512, y - 470) / 560;
    const glow = Math.max(0, 1 - d) * 0.35;
    const o = (y * W + x) * 4;
    buf[o] = Math.min(255, Math.round(r + (255 - r) * glow));
    buf[o + 1] = Math.min(255, Math.round(g + (250 - g) * glow));
    buf[o + 2] = Math.min(255, Math.round(b + (235 - b) * glow));
    buf[o + 3] = 255;
  }
}
// soft floor band
ellipse(512, 1010, 560, 90, [244, 214, 170], 0.55);

// sparkles
star4(180, 180, 16, GOLD, 0.85);
star4(850, 150, 12, GOLD, 0.8);
star4(905, 330, 9, [255, 190, 120], 0.8);
star4(130, 420, 10, [255, 190, 120], 0.75);
star4(760, 90, 8, GOLD, 0.7);

// ---- butterfly (the kitten's tiny friend) ----
function butterfly(cx: number, cy: number, s: number): void {
  ellipse(cx - 16 * s, cy - 8 * s, 20 * s, 13 * s, GOLD, 1);
  ellipse(cx + 16 * s, cy - 8 * s, 20 * s, 13 * s, GOLD, 1);
  ellipse(cx - 13 * s, cy + 10 * s, 13 * s, 9 * s, [255, 190, 90], 1);
  ellipse(cx + 13 * s, cy + 10 * s, 13 * s, 9 * s, [255, 190, 90], 1);
  ellipse(cx, cy, 5 * s, 12 * s, BROWN, 1);
  quadBezier([cx - 3 * s, cy - 11 * s], [cx - 10 * s, cy - 24 * s], [cx - 14 * s, cy - 26 * s], 2.5, BROWN, 1);
  quadBezier([cx + 3 * s, cy - 11 * s], [cx + 10 * s, cy - 24 * s], [cx + 14 * s, cy - 26 * s], 2.5, BROWN, 1);
}
butterfly(745, 205, 1);

// ---- soft ground shadow ----
ellipse(512, 895, 310, 52, [150, 95, 40], 0.16);

// ---- tail: curled around the right side ----
const tailPts: Array<[number, number, number]> = [];
for (let i = 0; i <= 24; i++) {
  const t = i / 24;
  // quadratic bezier from body edge up and around
  const x = (1 - t) * (1 - t) * 690 + 2 * (1 - t) * t * 880 + t * t * 845;
  const y = (1 - t) * (1 - t) * 800 + 2 * (1 - t) * t * 760 + t * t * 560;
  const r = 52 - 18 * t;
  tailPts.push([x, y, r]);
}
for (const [x, y, r] of tailPts) circle(x, y, r, ORANGE, 1);
// tail stripes
const stripeAt = [0.25, 0.45, 0.65, 0.85];
for (const s of stripeAt) {
  const [x, y, r] = tailPts[Math.round(s * 24)];
  thickLine(x - r * 0.55, y - r * 0.8, x + r * 0.55, y + r * 0.8, 10, ORANGE_DARK, 0.9);
}
circle(tailPts[24][0], tailPts[24][1], tailPts[24][2] * 0.82, CREAM, 1); // pale tail tip

// ---- body ----
ellipse(512, 705, 208, 188, ORANGE, 1);
ellipse(512, 735, 132, 128, CREAM, 1); // cream belly
// back paws
ellipse(385, 862, 72, 44, ORANGE, 1);
ellipse(639, 862, 72, 44, ORANGE, 1);
thickLine(372, 838, 372, 872, 4, ORANGE_DARK, 0.7);
thickLine(398, 838, 398, 872, 4, ORANGE_DARK, 0.7);
thickLine(626, 838, 626, 872, 4, ORANGE_DARK, 0.7);
thickLine(652, 838, 652, 872, 4, ORANGE_DARK, 0.7);

// ---- ears (behind head) ----
polygon([[352, 300], [352, 128], [486, 252]], ORANGE, 1);
polygon([[672, 300], [672, 128], [538, 252]], ORANGE, 1);
polygon([[372, 272], [366, 168], [452, 240]], PINK_SOFT, 1);
polygon([[652, 272], [658, 168], [572, 240]], PINK_SOFT, 1);

// ---- head ----
circle(512, 425, 196, ORANGE, 1);
// forehead tabby stripes
thickLine(468, 258, 462, 300, 13, ORANGE_DARK, 0.85);
thickLine(512, 248, 512, 292, 13, ORANGE_DARK, 0.85);
thickLine(556, 258, 562, 300, 13, ORANGE_DARK, 0.85);
// cheek stripes
thickLine(330, 430, 362, 448, 9, ORANGE_DARK, 0.7);
thickLine(332, 462, 362, 472, 9, ORANGE_DARK, 0.7);
thickLine(694, 430, 662, 448, 9, ORANGE_DARK, 0.7);
thickLine(692, 462, 662, 472, 9, ORANGE_DARK, 0.7);
// white muzzle / cheeks
ellipse(398, 505, 74, 56, CREAM, 1);
ellipse(626, 505, 74, 56, CREAM, 1);
ellipse(512, 545, 92, 52, CREAM, 1);
// blush
ellipse(378, 500, 30, 19, PINK, 0.45);
ellipse(646, 500, 30, 19, PINK, 0.45);

// ---- eyes: big, round, amber with huge highlights ----
function eye(cx: number, cy: number): void {
  ellipse(cx, cy, 50, 60, BROWN, 1); // outline
  ellipse(cx, cy, 45, 55, WHITE, 1);
  ellipse(cx, cy + 2, 35, 45, AMBER, 1);
  ellipse(cx, cy + 4, 17, 30, BLACK, 1); // pupil
  circle(cx - 13, cy - 16, 11, WHITE, 1); // main highlight
  circle(cx + 12, cy + 18, 5, WHITE, 0.9); // small highlight
  // upper lash hint
  quadBezier([cx - 44, cy - 34], [cx, cy - 62], [cx + 44, cy - 34], 6, ORANGE_DEEP, 0.85);
}
eye(424, 432);
eye(600, 432);

// ---- nose + mouth ----
polygon([[487, 508], [537, 508], [512, 536]], PINK, 1);
circle(494, 512, 8, PINK, 1);
circle(530, 512, 8, PINK, 1);
circle(512, 532, 8, PINK, 1);
quadBezier([512, 538], [498, 556], [482, 552], 5, BROWN, 1);
quadBezier([512, 538], [526, 556], [542, 552], 5, BROWN, 1);
quadBezier([512, 538], [512, 556], [512, 562], 5, BROWN, 1); // little chin line

// ---- whiskers ----
for (const s of [-1, 1]) {
  const bx = 512 + s * 108;
  thickLine(bx, 512, bx + s * 165, 486, 4, [250, 246, 236], 0.95);
  thickLine(bx, 534, bx + s * 170, 534, 4, [250, 246, 236], 0.95);
  thickLine(bx, 556, bx + s * 160, 580, 4, [250, 246, 236], 0.95);
}

// ---- front paws resting on the yarn ball ----
ellipse(448, 838, 56, 40, ORANGE, 1);
ellipse(576, 838, 56, 40, ORANGE, 1);
ellipse(448, 848, 40, 26, CREAM, 1);
ellipse(576, 848, 40, 26, CREAM, 1);
thickLine(448, 828, 448, 858, 4, ORANGE_DARK, 0.6);
thickLine(576, 828, 576, 858, 4, ORANGE_DARK, 0.6);

// ---- red yarn ball ----
circle(512, 884, 62, RED, 1);
quadBezier([452, 862], [500, 838], [556, 862], 7, RED_DARK, 0.9);
quadBezier([450, 892], [512, 866], [574, 892], 7, RED_DARK, 0.9);
quadBezier([456, 920], [512, 896], [568, 920], 7, RED_DARK, 0.9);
quadBezier([470, 940], [512, 922], [554, 940], 6, RED_DARK, 0.8);
ellipse(488, 856, 22, 12, WHITE, 0.35); // shine
// loose strand curling away
quadBezier([568, 912], [660, 950], [742, 918], 8, RED, 1);
quadBezier([742, 918], [792, 896], [776, 852], 8, RED, 1);
quadBezier([776, 852], [766, 824], [740, 828], 8, RED, 1);

// ---- tiny heart above the kitten (warmth) ----
function heart(cx: number, cy: number, s: number): void {
  circle(cx - 9 * s, cy - 4 * s, 11 * s, PINK, 0.9);
  circle(cx + 9 * s, cy - 4 * s, 11 * s, PINK, 0.9);
  polygon([[cx - 19 * s, cy - 2 * s], [cx + 19 * s, cy - 2 * s], [cx, cy + 18 * s]], PINK, 0.9);
}
heart(300, 150, 1);

// ---- PNG encode (filter 0, zlib level 9) ----
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter: none
  Buffer.from(buf.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // color type RGBA
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outDir = process.env.OUTPUT_DIR ?? "/output";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "entry.png");
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
