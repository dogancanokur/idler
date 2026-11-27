#!/usr/bin/env node
/**
 * public/assets/ altındaki png/json dosyalarını listeleyip public/assets/manifest.json üretir.
 * Oyun yalnızca manifest'te olan asset'leri yükler; olmayanlar için yer tutucu çizer (404 yok).
 * `npm run dev` / `npm run build` öncesi otomatik çalışır (predev/prebuild); dev sunucusu
 * çalışırken public/assets değişirse vite eklentisi yeniden üretir.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTS = new Set(['.png', '.json', '.webp']);
const MANIFEST = 'manifest.json';

function walk(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    if (name.startsWith('.')) continue;
    const p = join(dir, name);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** Manifest içeriğini hesaplar: `{ version: 1, files: ["dusman/fare.png", ...] }` */
export function collectAssets(assetsDir) {
  const files = walk(assetsDir, [])
    .map((p) => relative(assetsDir, p).split(sep).join('/'))
    .filter((f) => f !== MANIFEST && EXTS.has(f.slice(f.lastIndexOf('.')).toLowerCase()))
    .sort();
  return { version: 1, files };
}

/** Manifest'i yazar (içerik değişmediyse dokunmaz). Yazılan dosya sayısını döndürür. */
export function generateManifest(rootDir) {
  const assetsDir = resolve(rootDir, 'public', 'assets');
  mkdirSync(assetsDir, { recursive: true });
  const data = collectAssets(assetsDir);
  const text = JSON.stringify(data, null, 2) + '\n';
  const target = join(assetsDir, MANIFEST);
  let old = '';
  try {
    old = readFileSync(target, 'utf8');
  } catch {
    /* yok */
  }
  if (old !== text) writeFileSync(target, text);
  return data.files.length;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const n = generateManifest(root);
  console.log(`[assets] manifest: ${n} dosya (public/assets/manifest.json)`);
}
