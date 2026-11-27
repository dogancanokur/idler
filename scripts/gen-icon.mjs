// Yer tutucu uygulama ikonu üretir (1024x1024 PNG): koyu zemin üzerinde izometrik altın karo.
// Kullanım: node scripts/gen-icon.mjs  ->  src-tauri/icons/source.png
// Sonra: npx tauri icon src-tauri/icons/source.png -o src-tauri/icons
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const S = 1024;
const px = Buffer.alloc(S * S * 4);
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const dx = Math.abs(x - S / 2) / (S * 0.42);
    const dy = Math.abs(y - S / 2) / (S * 0.24);
    const top = Math.abs(x - S / 2) / (S * 0.42) + Math.abs(y - S * 0.42) / (S * 0.21);
    let r = 28, g = 24, b = 36, a = 255;
    if (dx + dy <= 1) { r = 120; g = 84; b = 40; }
    if (top <= 1) { r = 230; g = 180; b = 70; }
    // köşeleri yuvarla
    const cx = Math.max(0, Math.abs(x - S / 2) - (S / 2 - 160));
    const cy = Math.max(0, Math.abs(y - S / 2) - (S / 2 - 160));
    if (cx * cx + cy * cy > 160 * 160) a = 0;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
  }
}
const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) {
  raw[y * (S * 4 + 1)] = 0;
  px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
}
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (buf) => {
  let c = -1;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);
mkdirSync('src-tauri/icons', { recursive: true });
writeFileSync('src-tauri/icons/source.png', png);
console.log('src-tauri/icons/source.png yazıldı');
