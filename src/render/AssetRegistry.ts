/**
 * Asset kayıt defteri: manifest'te olan sprite sheet / statik görselleri yükler,
 * olmayanlar için `null` döner (çağıran yer tutucu çizer). 404 isteği hiç yapılmaz.
 */
import { Assets, Rectangle, Texture } from 'pixi.js';
import { assetPath, assetUrl, AssetManifest, loadManifest, type AssetCategory } from './manifest';
import { frameRect, parseSheetMeta, sheetFitsImage, type FrameRect, type SheetMeta } from './sheet';

export interface LoadedSheet {
  meta: SheetMeta;
  /** textures[animName][dirIndex][frame] */
  textures: Record<string, Texture[][]>;
}

export class AssetRegistry {
  private readonly sheets = new Map<string, LoadedSheet | null>();
  private readonly images = new Map<string, Texture | null>();
  private readonly pending = new Map<string, Promise<unknown>>();

  constructor(
    readonly manifest: AssetManifest,
    private readonly baseUrl: string,
  ) {}

  static async create(baseUrl: string = import.meta.env.BASE_URL): Promise<AssetRegistry> {
    const manifest = await loadManifest((u) => fetch(u, { cache: 'no-cache' }), baseUrl);
    return new AssetRegistry(manifest, baseUrl);
  }

  url(category: AssetCategory, id: string, ext: 'png' | 'json'): string {
    return assetUrl(this.baseUrl, assetPath(category, id, ext));
  }

  /** Yüklenmiş sheet (veya yoksa/yüklenmediyse null). Senkron. */
  sheet(category: AssetCategory, id: string): LoadedSheet | null {
    return this.sheets.get(`${category}/${id}`) ?? null;
  }

  image(category: AssetCategory, id: string): Texture | null {
    return this.images.get(`${category}/${id}`) ?? null;
  }

  /** Sheet'i yükler; manifest'te yoksa ağa çıkmadan null. Hata olursa sessizce null. */
  async loadSheet(category: AssetCategory, id: string): Promise<LoadedSheet | null> {
    const key = `${category}/${id}`;
    if (this.sheets.has(key)) return this.sheets.get(key)!;
    if (!this.manifest.hasSheet(category, id)) {
      this.sheets.set(key, null);
      return null;
    }
    const p = this.pending.get(key);
    if (p) return p as Promise<LoadedSheet | null>;
    const job = (async (): Promise<LoadedSheet | null> => {
      try {
        const res = await fetch(this.url(category, id, 'json'));
        const meta = res.ok ? parseSheetMeta(await res.json()) : null;
        if (!meta) return null;
        const tex: Texture = await Assets.load(this.url(category, id, 'png'));
        if (!sheetFitsImage(meta, tex.source.width, tex.source.height)) {
          console.warn(`[assets] ${key}: sheet boyutu metadata ile uyuşmuyor, yer tutucu kullanılıyor`);
          return null;
        }
        return { meta, textures: sliceSheet(tex, meta) };
      } catch (e) {
        console.warn(`[assets] ${key} yüklenemedi, yer tutucu kullanılıyor`, e);
        return null;
      }
    })();
    this.pending.set(key, job);
    const result = await job;
    this.sheets.set(key, result);
    this.pending.delete(key);
    return result;
  }

  async loadImage(category: AssetCategory, id: string): Promise<Texture | null> {
    const key = `${category}/${id}`;
    if (this.images.has(key)) return this.images.get(key)!;
    let t: Texture | null = null;
    if (this.manifest.hasImage(category, id)) {
      try {
        t = await Assets.load(this.url(category, id, 'png'));
      } catch {
        t = null;
      }
    }
    this.images.set(key, t);
    return t;
  }

  /** Birden çok görseli paralel yükler (eksikler için istek yapılmaz). */
  async preloadImages(category: AssetCategory, ids: readonly string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.loadImage(category, id)));
  }
}

/** Sheet dokusunu kare dokularına böler (yükleme anında bir kez). */
export function sliceSheet(tex: Texture, meta: SheetMeta): Record<string, Texture[][]> {
  const out: Record<string, Texture[][]> = {};
  const r: FrameRect = { x: 0, y: 0, w: 0, h: 0 };
  for (const [name, anim] of Object.entries(meta.animations)) {
    const dirs: Texture[][] = [];
    for (let d = 0; d < meta.directions.length; d++) {
      const frames: Texture[] = [];
      for (let f = 0; f < anim.frames; f++) {
        frameRect(meta, anim, d, f, r);
        frames.push(new Texture({ source: tex.source, frame: new Rectangle(r.x, r.y, r.w, r.h) }));
      }
      dirs.push(frames);
    }
    out[name] = dirs;
  }
  return out;
}
