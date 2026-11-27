/**
 * Sprite sheet metadata (docs/codex/00-genel-kurallar.md §5) ayrıştırma ve kare matematiği.
 * Saf TypeScript: PixiJS/DOM bilmez (testlenebilir).
 */

export const DIRECTIONS = ['SE', 'SW', 'NE', 'NW'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export interface AnimDef {
  /** Animasyonun ilk (SE) satırı */
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
  /** Vuruş karesi (attack/cast) */
  hitFrame?: number;
}

export interface SheetMeta {
  id: string;
  frameWidth: number;
  frameHeight: number;
  anchor: { x: number; y: number };
  directions: Direction[];
  animations: Record<string, AnimDef>;
}

export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPosInt = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v > 0;
const isNonNegInt = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 0;

/**
 * JSON metadata'yı doğrular. Geçersizse `null` döner (çağıran yer tutucuya düşer).
 * Eksik `anchor` alt-orta (w/2, h-4) varsayılır; eksik `directions` SE,SW,NE,NW.
 */
export function parseSheetMeta(raw: unknown): SheetMeta | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isPosInt(r.frameWidth) || !isPosInt(r.frameHeight)) return null;
  const fw = r.frameWidth;
  const fh = r.frameHeight;

  let anchor = { x: fw / 2, y: fh - 4 };
  if (r.anchor && typeof r.anchor === 'object') {
    const a = r.anchor as Record<string, unknown>;
    if (isNum(a.x) && isNum(a.y)) anchor = { x: a.x, y: a.y };
  }

  let directions: Direction[] = [...DIRECTIONS];
  if (Array.isArray(r.directions)) {
    const ds = r.directions.filter((d): d is Direction => (DIRECTIONS as readonly string[]).includes(d as string));
    if (ds.length === 0 || ds.length !== r.directions.length) return null;
    directions = ds;
  }

  if (!r.animations || typeof r.animations !== 'object') return null;
  const animations: Record<string, AnimDef> = {};
  for (const [name, v] of Object.entries(r.animations as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') return null;
    const a = v as Record<string, unknown>;
    if (!isNonNegInt(a.row) || !isPosInt(a.frames) || !isNum(a.fps) || a.fps <= 0) return null;
    const def: AnimDef = { row: a.row, frames: a.frames, fps: a.fps, loop: a.loop === true };
    if (isNonNegInt(a.hitFrame)) def.hitFrame = Math.min(a.hitFrame, a.frames - 1);
    animations[name] = def;
  }
  if (Object.keys(animations).length === 0) return null;

  return { id: typeof r.id === 'string' ? r.id : '', frameWidth: fw, frameHeight: fh, anchor, directions, animations };
}

/** Sheet'in olması gereken sütun/satır sayısı (doğrulama için). */
export function sheetGrid(meta: SheetMeta): { cols: number; rows: number } {
  let cols = 0;
  let rows = 0;
  const nd = meta.directions.length;
  for (const a of Object.values(meta.animations)) {
    cols = Math.max(cols, a.frames);
    rows = Math.max(rows, a.row + nd);
  }
  return { cols, rows };
}

/** Görüntü boyutu metadata ile uyumlu mu (her animasyon satırı sheet içinde mi). */
export function sheetFitsImage(meta: SheetMeta, imgW: number, imgH: number): boolean {
  const g = sheetGrid(meta);
  return g.cols * meta.frameWidth <= imgW && g.rows * meta.frameHeight <= imgH;
}

export interface ResolvedDirection {
  /** `directions` içindeki satır ofseti */
  index: number;
  /** Yatay aynalama gerekli mi */
  mirror: boolean;
}

const MIRROR: Record<Direction, Direction> = { SE: 'SW', SW: 'SE', NE: 'NW', NW: 'NE' };
const DOWN: Record<Direction, Direction> = { SE: 'SE', SW: 'SW', NE: 'SE', NW: 'SW' };

/**
 * İstenen yönü sheet'teki satıra çevirir. Sheet'te yoksa:
 * 1) aynası varsa onu aynalayarak, 2) aşağı bakan karşılığı (NE→SE, NW→SW),
 * 3) onun aynası, 4) ilk yön.
 */
export function resolveDirection(meta: SheetMeta, dir: Direction): ResolvedDirection {
  const ds = meta.directions;
  let i = ds.indexOf(dir);
  if (i >= 0) return { index: i, mirror: false };
  i = ds.indexOf(MIRROR[dir]);
  if (i >= 0) return { index: i, mirror: true };
  const down = DOWN[dir];
  i = ds.indexOf(down);
  if (i >= 0) return { index: i, mirror: false };
  i = ds.indexOf(MIRROR[down]);
  if (i >= 0) return { index: i, mirror: true };
  return { index: 0, mirror: false };
}

/** Kare hücresinin sheet içindeki piksel dikdörtgeni. `out` verilirse yeniden kullanılır. */
export function frameRect(meta: SheetMeta, anim: AnimDef, dirIndex: number, frame: number, out?: FrameRect): FrameRect {
  const o = out ?? { x: 0, y: 0, w: 0, h: 0 };
  const f = Math.max(0, Math.min(anim.frames - 1, frame | 0));
  const d = Math.max(0, Math.min(meta.directions.length - 1, dirIndex | 0));
  o.x = f * meta.frameWidth;
  o.y = (anim.row + d) * meta.frameHeight;
  o.w = meta.frameWidth;
  o.h = meta.frameHeight;
  return o;
}

/** Animasyonun toplam süresi (ms) */
export function animDurationMs(anim: AnimDef): number {
  return (anim.frames * 1000) / anim.fps;
}

/** Geçen süreye göre kare indeksi: loop'ta sarar, loop değilse son karede kalır. */
export function frameAt(anim: AnimDef, elapsedMs: number): number {
  if (!(elapsedMs > 0)) return 0;
  const f = Math.floor((elapsedMs * anim.fps) / 1000);
  return anim.loop ? f % anim.frames : Math.min(anim.frames - 1, f);
}

export function isAnimDone(anim: AnimDef, elapsedMs: number): boolean {
  return !anim.loop && elapsedMs >= animDurationMs(anim);
}

/** Vuruş karesinin başladığı an (ms). hitFrame yoksa ortadaki kare. */
export function hitTimeMs(anim: AnimDef): number {
  const hf = anim.hitFrame ?? Math.floor(anim.frames / 2);
  return (hf * 1000) / anim.fps;
}

/** Normalize edilmiş anchor (Pixi Sprite.anchor için 0..1). */
export function normalizedAnchor(meta: SheetMeta): { x: number; y: number } {
  return { x: meta.anchor.x / meta.frameWidth, y: meta.anchor.y / meta.frameHeight };
}
