/**
 * Asset manifest'i (`public/assets/manifest.json`, `scripts/gen-asset-manifest.mjs` üretir).
 * Mevcut dosyaları listeler; listede olmayan asset hiç istenmez (404 spam yok) ve yer tutucu kullanılır.
 * Manifest yoksa / bozuksa: tüm asset'ler yer tutucu.
 * Saf TypeScript (fetch dışarıdan verilir) — testlenebilir.
 */

export const MANIFEST_PATH = 'assets/manifest.json';

export type AssetCategory = 'kahraman' | 'yoldas' | 'dusman' | 'zemin' | 'koy' | 'ikon' | 'ui';

export class AssetManifest {
  private readonly files: ReadonlySet<string>;

  constructor(files: Iterable<string> = []) {
    this.files = new Set(files);
  }

  static empty(): AssetManifest {
    return new AssetManifest();
  }

  /** `kategori/dosya.ext` (assets/ öneki olmadan) */
  has(path: string): boolean {
    return this.files.has(path);
  }

  get size(): number {
    return this.files.size;
  }

  /** Animasyonlu birim: hem png hem json gerekir. */
  hasSheet(category: AssetCategory, id: string): boolean {
    return this.has(`${category}/${id}.png`) && this.has(`${category}/${id}.json`);
  }

  /** Statik görsel (zemin, ikon...) */
  hasImage(category: AssetCategory, id: string): boolean {
    return this.has(`${category}/${id}.png`);
  }
}

/** Manifest JSON'unu ayrıştırır; geçersizse boş manifest. */
export function parseManifest(raw: unknown): AssetManifest {
  if (!raw || typeof raw !== 'object') return AssetManifest.empty();
  const files = (raw as { files?: unknown }).files;
  if (!Array.isArray(files)) return AssetManifest.empty();
  const ok = files.filter(
    (f): f is string => typeof f === 'string' && f.length > 0 && !f.startsWith('/') && !f.includes('..'),
  );
  return new AssetManifest(ok);
}

export type FetchLike = (url: string) => Promise<{ ok: boolean; text(): Promise<string> }>;

/**
 * Manifest'i yükler. Ağ hatası, 404 veya JSON olmayan yanıt (Vite SPA fallback'i index.html döndürür)
 * sessizce boş manifest'e düşer.
 */
export async function loadManifest(fetchFn: FetchLike, baseUrl = '/'): Promise<AssetManifest> {
  try {
    const res = await fetchFn(assetUrl(baseUrl, MANIFEST_PATH));
    if (!res.ok) return AssetManifest.empty();
    const text = await res.text();
    if (!text.trimStart().startsWith('{')) return AssetManifest.empty();
    return parseManifest(JSON.parse(text));
  } catch {
    return AssetManifest.empty();
  }
}

/** base URL + göreli yol (çift / olmadan). */
export function assetUrl(baseUrl: string, path: string): string {
  const b = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return b + path.replace(/^\/+/, '');
}

/** `assets/<kategori>/<id>.<ext>` göreli yolu */
export function assetPath(category: AssetCategory, id: string, ext: 'png' | 'json'): string {
  return `assets/${category}/${id}.${ext}`;
}

let shared: Promise<AssetManifest> | null = null;

/** Uygulama genelinde tek manifest yüklemesi (UI ve sahne paylaşır). */
export function sharedManifest(baseUrl: string = import.meta.env.BASE_URL): Promise<AssetManifest> {
  if (!shared) shared = loadManifest((u) => fetch(u, { cache: 'no-cache' }), baseUrl);
  return shared;
}
