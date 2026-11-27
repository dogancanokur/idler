/**
 * İzometrik (2:1) geometri, derinlik sıralama anahtarı ve oda yerleşimi.
 * Saf TypeScript (PixiJS bilmez) — testlenebilir.
 *
 * Izgara: gx ekranda sağ-aşağı (SE), gy sol-aşağı (SW) ilerler.
 * Karo 64x32: ekran x = (gx - gy) * 32, ekran y = (gx + gy) * 16 (karo merkezi).
 */

export const TILE_W = 64;
export const TILE_H = 32;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;

export interface Point {
  x: number;
  y: number;
}

/** Izgara → ekran (karo merkezi). `out` ile tahsis yapmadan kullanılabilir. */
export function gridToScreen(gx: number, gy: number, out?: Point): Point {
  const o = out ?? { x: 0, y: 0 };
  o.x = (gx - gy) * HALF_W;
  o.y = (gx + gy) * HALF_H;
  return o;
}

/** Ekran → ızgara (ters dönüşüm). */
export function screenToGrid(sx: number, sy: number, out?: Point): Point {
  const o = out ?? { x: 0, y: 0 };
  o.x = (sx / HALF_W + sy / HALF_H) / 2;
  o.y = (sy / HALF_H - sx / HALF_W) / 2;
  return o;
}

/** Derinlik katmanları: aynı iso y'de hangisi önde. */
export const LAYER = {
  floor: 0,
  decal: 1,
  wall: 2,
  prop: 3,
  unit: 4,
  effect: 5,
} as const;

/**
 * Derinlik sıralama anahtarı (Pixi zIndex). Ekran y (iso derinliği) baskın,
 * eşitlikte katman, sonra ekran x (soldaki önce). Zemin her zaman en altta.
 */
export function depthKey(screenY: number, layer: number, screenX = 0): number {
  if (layer === LAYER.floor) return -1_000_000 + Math.round(screenY);
  return Math.round(screenY * 16) * 8 + layer + Math.max(0, Math.min(0.99, (screenX + 2048) / 4096));
}

// ---------------------------------------------------------------------------
// Oda yerleşimi

export const ROOM_W = 10;
export const ROOM_H = 10;

export interface FloorCell {
  gx: number;
  gy: number;
  variant: number;
}
export interface WallCell {
  gx: number;
  gy: number;
  variant: number;
  /** 0 = taban, 1 = üst sıra */
  level: number;
}
export interface PropCell {
  gx: number;
  gy: number;
  /** temanın prop listesindeki indeks */
  index: number;
}
export interface RoomLayout {
  w: number;
  h: number;
  floor: FloorCell[];
  walls: WallCell[];
  props: PropCell[];
}

/** Küçük deterministik karıştırma (oda çeşitliliği; sim RNG'sine dokunmaz). */
export function hash2(a: number, b: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Prop yerleri (savaş alanının dışında, duvar diplerinde ve köşelerde). */
const PROP_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [1, 0], [6, 0], [0, 3], [0, 7], [9, 1], [8, 0], [0, 9],
];

/**
 * Tema için oda yerleşimi: ROOM_W x ROOM_H zemin, arka kenarlarda (gy=-1 satırı ve gx=-1 sütunu)
 * iki katlı duvar, birkaç prop. Aynı seed aynı odayı üretir.
 */
export function buildRoom(seed: number, propCount: number, w = ROOM_W, h = ROOM_H): RoomLayout {
  const floor: FloorCell[] = [];
  for (let gy = 0; gy < h; gy++)
    for (let gx = 0; gx < w; gx++) {
      const r = hash2(gx, gy, seed);
      floor.push({ gx, gy, variant: r < 0.6 ? 0 : r < 0.85 ? 1 : 2 });
    }
  const walls: WallCell[] = [];
  for (let level = 0; level < 2; level++) {
    for (let gx = -1; gx < w; gx++) walls.push({ gx, gy: -1, variant: wallVariant(gx, -1, level, seed), level });
    for (let gy = 0; gy < h; gy++) walls.push({ gx: -1, gy, variant: wallVariant(-1, gy, level, seed), level });
  }
  const props: PropCell[] = [];
  if (propCount > 0) {
    for (let i = 0; i < PROP_SPOTS.length; i++) {
      const [gx, gy] = PROP_SPOTS[i]!;
      if (gx >= w || gy >= h) continue;
      // ilk propCount yerde her prop bir kez (karışık sırayla), kalanlarda rastgele
      const index = i < propCount ? (i + Math.floor(hash2(0, 7, seed) * propCount)) % propCount : Math.floor(hash2(i, 7, seed) * propCount);
      props.push({ gx, gy, index });
    }
  }
  return { w, h, floor, walls, props };
}

function wallVariant(gx: number, gy: number, level: number, seed: number): number {
  const r = hash2(gx + 31, gy + 17 + level * 101, seed);
  return r < 0.65 ? 0 : r < 0.85 ? 1 : 2;
}

// ---------------------------------------------------------------------------
// Birim yerleri

/** Kahraman: odanın sol tarafı. */
export const HERO_SLOT: Readonly<Point> = { x: 3.2, y: 6.2 };
/** Kahramanın giriş noktası (sol kenar) */
export const HERO_ENTRY: Readonly<Point> = { x: 0.6, y: 9.6 };

const ENEMY_SLOTS: ReadonlyArray<Readonly<Point>> = [
  { x: 6.3, y: 3.5 },
  { x: 7.4, y: 4.7 },
  { x: 5.4, y: 2.4 },
  { x: 7.9, y: 2.9 },
];
const BOSS_SLOT: Readonly<Point> = { x: 6.6, y: 3.2 };

/** i. düşmanın ızgara konumu (dalga boyutu en fazla 4; boss tek başına). */
export function enemySlot(i: number, boss: boolean): Readonly<Point> {
  if (boss) return BOSS_SLOT;
  return ENEMY_SLOTS[i % ENEMY_SLOTS.length]!;
}

/** Düşmanın yürüyerek geldiği nokta (sağ kenar dışı). */
export function enemyEntry(slot: Readonly<Point>, out?: Point): Point {
  const o = out ?? { x: 0, y: 0 };
  o.x = slot.x + 3.2;
  o.y = slot.y - 2.6;
  return o;
}

/** Oda + duvarların ekran sınırları (kamera sığdırma için). */
export function roomBounds(w = ROOM_W, h = ROOM_H, wallHeight = 64): { minX: number; minY: number; maxX: number; maxY: number } {
  // köşeler: (-1,-1) üst, (w, -1) sağ, (w, h) alt, (-1, h) sol — karo kenarlarıyla
  const top = gridToScreen(-1, -1);
  const right = gridToScreen(w - 0.5, -1.5);
  const bottom = gridToScreen(w - 0.5, h - 0.5);
  const left = gridToScreen(-1.5, h - 0.5);
  return {
    minX: left.x,
    maxX: right.x,
    minY: top.y - HALF_H - wallHeight,
    maxY: bottom.y,
  };
}

/** Doğrusal ara değer */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Yumuşak geçiş (0..1) */
export function easeOutCubic(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u;
}
