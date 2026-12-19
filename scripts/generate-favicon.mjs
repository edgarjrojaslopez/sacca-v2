import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Institutional SACCA logo generator.
// Draws the design in a 64x64 unit space and emits multi-size ICO files.

const NAVY = [15, 34, 68, 255];
const GOLD = [232, 179, 61, 255];

function buildCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
}
const CRC_TABLE = buildCrcTable();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const dataBuf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(dataBuf.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, dataBuf])), 0);
  return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf]);
}

function makePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x += 1) {
      const src = (y * width + x) * 4;
      const dst = rowStart + 1 + x * 4;
      raw[dst] = rgba[src];
      raw[dst + 1] = rgba[src + 1];
      raw[dst + 2] = rgba[src + 2];
      raw[dst + 3] = rgba[src + 3];
    }
  }
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', Buffer.from(deflateSync(raw))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return png;
}

function sdRoundBox(x, y, cx, cy, w, h, r) {
  const qx = Math.max(Math.abs(x - cx) - (w / 2 - r), 0);
  const qy = Math.max(Math.abs(y - cy) - (h / 2 - r), 0);
  const cornerDist = Math.hypot(Math.abs(x - cx) - (w / 2 - r), Math.abs(y - cy) - (h / 2 - r));
  return Math.min(qx, qy, cornerDist) - r;
}

function distTo(x, y, cx, cy) {
  return Math.hypot(x - cx, y - cy);
}

function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    if (yi > y !== yj > y) {
      const xIntersect = ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (x < xIntersect) inside = !inside;
    }
  }
  return inside;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const s = 64;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const x = ((px + 0.5) / size) * s;
      const y = ((py + 0.5) / size) * s;
      let color = null;
      if (sdRoundBox(x, y, 0, 0, s, s, 14) <= 0) {
        color = NAVY;
      } else if (distTo(x, y, 32, 32) <= 21) {
        color = GOLD;
      } else if (
        pointInPoly(x, y, [
          [32, 24],
          [41, 36],
          [41, 46],
          [23, 46],
          [23, 36],
        ])
      ) {
        color = NAVY;
      }
      const idx = (py * size + px) * 4;
      rgba[idx] = color ? color[0] : 255;
      rgba[idx + 1] = color ? color[1] : 255;
      rgba[idx + 2] = color ? color[2] : 255;
      rgba[idx + 3] = color ? color[3] : 255;
    }
  }
  return rgba;
}

function makeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  const blobs = [];
  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.width, 0);
    entry.writeUInt8(img.height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    blobs.push(img.png);
    offset += img.png.length;
  }
  return Buffer.concat([header, ...entries, ...blobs]);
}

const publicDir = resolve(process.cwd(), 'public');
const sizes = [
  { width: 16, height: 16 },
  { width: 32, height: 32 },
  { width: 48, height: 48 },
];

const images = sizes.map((size) => ({
  width: size.width,
  height: size.height,
  png: makePng(size.width, size.height, renderIcon(size.width)),
}));

const ico = makeIco(images);
writeFileSync(resolve(publicDir, 'favicon.ico'), ico);
console.log(`favicon.ico generated: ${images.length} sizes (16/32/48), ${ico.length} bytes`);
