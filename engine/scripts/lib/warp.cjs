// 꾸불(warp) 렌더 처리(11/1): Chrome SVG 밀기(feDisplacementMap)는 보간 없이 픽셀을 집어 와서 얇은 테두리가 1~3px로 들쭉날쭉해짐.
// 렌더할 때는 꾸불 줄만 필터 없이 따로 찍고(B), 나머지(A) 위에 보간(양선형)으로 밀어서 얹음. 추가 설치 없이 node 기본 zlib로 PNG를 읽고 씀.
// 세기·무늬 = 엔진 SVG 꾸불을 광류로 잰 값(가장자리 밀림 가로 1.43px·세로 1.01px @글자 118.8px, 글자 크기 비례, 무늬 주기 가로 S/1.1·세로 S/2.05)
const zlib = require('zlib');
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function decodePNG(buf) {
  let p = 8, W = 0, H = 0, ct = 0, bd = 0; const idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); bd = d[8]; ct = d[9]; if (d[12]) throw new Error('interlaced PNG'); }
    else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break; p += 12 + len; }
  if (bd !== 8 || (ct !== 6 && ct !== 2)) throw new Error(`PNG 형식 미지원 ct=${ct} bd=${bd}`);
  const ch = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = W * ch, out = new Uint8Array(W * H * 4); const prev = new Uint8Array(st), cur = new Uint8Array(st);
  for (let y = 0; y < H; y++) { const f = raw[y * (st + 1)], row = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let i = 0; i < st; i++) { const a = i >= ch ? cur[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0; let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255; }
    for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, q = x * ch; out[o] = cur[q]; out[o + 1] = cur[q + 1]; out[o + 2] = cur[q + 2]; out[o + 3] = ch === 4 ? cur[q + 3] : 255; }
    prev.set(cur); }
  return { W, H, px: out };
}
function encodePNG(W, H, px) {
  const st = W * 4, raw = Buffer.alloc((st + 1) * H);
  for (let y = 0; y < H; y++) { const o = y * (st + 1); raw[o] = 1; for (let i = 0; i < st; i++) raw[o + 1 + i] = (px[y * st + i] - (i >= 4 ? px[y * st + i - 4] : 0)) & 255; }   // 필터 1(Sub)
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
// 부드러운 잡음(값 잡음 + smoothstep), 화면 좌표에 고정(테두리 상자가 프레임마다 달라도 무늬는 그대로)
function hash(a, b, c, d) { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + d * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function gauss(seed, k, i, j) { return (hash(seed, k, i, j) + hash(seed + 7, k, i, j) + hash(seed + 13, k, i, j) - 1.5) * 2; }
const sm = t => t * t * (3 - 2 * t);
function noise(seed, k, X, Y, gx, gy) { const fx = X / gx, fy = Y / gy, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j);
  const a = gauss(seed, k, i, j), b = gauss(seed, k, i + 1, j), c = gauss(seed, k, i, j + 1), d = gauss(seed, k, i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
const NORM = (() => { let s = 0, n = 0; for (let q = 0; q < 6000; q++) { const v = noise(99, 0, q * 7.31, q * 3.17, 10, 10); s += v * v; n++; } return 1 / Math.sqrt(s / n); })();
// A(꾸불 뺀 화면) + B(꾸불 줄만, 필터 없이) → B를 밀어 A 위에 얹은 PNG
function compose(pngA, pngB, states) {
  const A = decodePNG(pngA), B = decodePNG(pngB), W = A.W, H = A.H, out = Buffer.from(A.px), bp = B.px;
  const Bw = new Float32Array(W * H * 4);   // 밀린 B(프리멀티)
  for (let i = 0; i < W * H; i++) { const a = bp[i * 4 + 3] / 255; Bw[i * 4] = bp[i * 4] * a; Bw[i * 4 + 1] = bp[i * 4 + 1] * a; Bw[i * 4 + 2] = bp[i * 4 + 2] * a; Bw[i * 4 + 3] = a; }
  for (const s of states) {
    const S = s.S, gx = 2.5 * S / 1.1 / 6, gy = 2.5 * S / 2.05 / 6, u = 2 * Math.PI * Math.max(0, s.d) / (s.per || 2.67), v = u * 0.73 + 1.1, kx = 1.43 / 118.8 * S * s.e * (s.amp ?? 1) * NORM, ky = 1.01 / 118.8 * S * s.e * (s.amp ?? 1) * NORM;
    const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v), x0 = Math.max(0, s.x), y0 = Math.max(0, s.y), x1 = Math.min(W, s.x + s.w), y1 = Math.min(H, s.y + s.h);
    const src = new Float32Array((x1 - x0) * (y1 - y0) * 4);   // 이 상자 안 원본(프리멀티)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = ((y - y0) * (x1 - x0) + (x - x0)) * 4, q = (y * W + x) * 4; src[o] = Bw[q]; src[o + 1] = Bw[q + 1]; src[o + 2] = Bw[q + 2]; src[o + 3] = Bw[q + 3]; }
    const SW = x1 - x0, SH = y1 - y0, at = (xx, yy, c) => (xx < 0 || yy < 0 || xx >= SW || yy >= SH) ? 0 : src[(yy * SW + xx) * 4 + c];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = kx * (cu * noise(s.seed, 0, x, y, gx, gy) + su * noise(s.seed, 1, x, y, gx, gy)), dy = ky * (cv * noise(s.seed, 2, x, y, gx, gy) + sv * noise(s.seed, 3, x, y, gx, gy));
      const sx = x - x0 + dx, sy = y - y0 + dy, ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy, q = (y * W + x) * 4;
      for (let c = 0; c < 4; c++) Bw[q + c] = (at(ix, iy, c) * (1 - fx) + at(ix + 1, iy, c) * fx) * (1 - fy) + (at(ix, iy + 1, c) * (1 - fx) + at(ix + 1, iy + 1, c) * fx) * fy; }
  }
  for (let i = 0; i < W * H; i++) { const q = i * 4, ab = Bw[q + 3]; if (ab <= 1e-4) continue; const aa = out[q + 3] / 255, ao = ab + aa * (1 - ab);   // B를 A 위에(source-over)
    for (let c = 0; c < 3; c++) out[q + c] = Math.max(0, Math.min(255, Math.round((Bw[q + c] + out[q + c] * aa * (1 - ab)) / ao))); out[q + 3] = Math.round(ao * 255); }
  return encodePNG(W, H, out);
}
module.exports = { compose, decodePNG, encodePNG };
