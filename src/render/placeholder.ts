/**
 * Yer tutucu çizimler (asset gelene kadar). Pixi GraphicsContext olarak bir kez üretilir ve
 * önbellekten paylaşılır (her örnek `new Graphics(ctx)` — yeniden tessellation yok).
 * Kurallar docs/codex/00: dış hat #1B1626, ışık sol-üst (üst > sol > sağ yüz), ayak noktası (0,0).
 */
import { GraphicsContext } from 'pixi.js';
import { HALF_H, HALF_W } from './iso';
import type { PropKind, ThemeDef, UnitVisual } from './themes';

const INK = 0x1b1626;
const cache = new Map<string, GraphicsContext>();

function cached(key: string, build: (g: GraphicsContext) => void): GraphicsContext {
  let c = cache.get(key);
  if (!c) {
    c = new GraphicsContext();
    build(c);
    cache.set(key, c);
  }
  return c;
}

/** Rengi açar (+) / koyulaştırır (-), f ∈ [-1, 1] */
export function shade(color: number, f: number): number {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  const t = f < 0 ? 0 : 255;
  const k = Math.abs(f);
  const m = (c: number) => Math.round(c + (t - c) * k);
  return (m(r) << 16) | (m(g) << 8) | m(b);
}

// ---------------------------------------------------------------------------
// Zemin / duvar

const diamond = (cx: number, cy: number, hw: number, hh: number) => [cx, cy - hh, cx + hw, cy, cx, cy + hh, cx - hw, cy];

export function floorTile(theme: ThemeDef, variant: number): GraphicsContext {
  return cached(`floor:${theme.id}:${variant}`, (g) => {
    const base = theme.floor[variant % 3]!;
    g.poly(diamond(0, 0, HALF_W + 0.5, HALF_H + 0.25)).fill(base);
    // ışık sol-üst: üst-sol kenara ince açık şerit
    g.poly([-HALF_W + 3, 0, 0, -HALF_H + 1.5, 0, -HALF_H + 4, -HALF_W + 7, 0]).fill({ color: shade(base, 0.18), alpha: 0.6 });
    g.poly(diamond(0, 0, HALF_W, HALF_H)).stroke({ width: 1, color: theme.floorLine, alpha: 0.45 });
    if (variant === 1) {
      // çatlak
      g.moveTo(-12, -2).lineTo(-4, 1).lineTo(2, -1).lineTo(9, 3).stroke({ width: 1, color: shade(base, -0.35), alpha: 0.9 });
      g.ellipse(10, -5, 4, 2).fill({ color: shade(base, -0.15), alpha: 0.7 });
    } else if (variant === 2) {
      // çakıl / leke
      g.ellipse(-8, 3, 2.2, 1.3).fill(shade(base, 0.25));
      g.ellipse(6, -4, 1.6, 1).fill(shade(base, 0.2));
      g.ellipse(12, 4, 2.5, 1.4).fill(shade(base, -0.2));
      g.ellipse(-2, -6, 6, 2.5).fill({ color: shade(base, -0.12), alpha: 0.6 });
    } else {
      // taş plakalar: ortadan derz
      g.moveTo(-HALF_W / 2, -HALF_H / 2).lineTo(HALF_W / 2, HALF_H / 2).stroke({ width: 1, color: theme.floorLine, alpha: 0.25 });
    }
  });
}

const WALL_H = 32;

/** İzometrik duvar küpü; ayak (0,0) = taban elmasının merkezi. */
export function wallBlock(theme: ThemeDef, variant: number): GraphicsContext {
  return cached(`wall:${theme.id}:${variant}`, (g) => {
    const [top, left, right] = theme.wall;
    const H = WALL_H;
    const lf = [-HALF_W, -H, 0, HALF_H - H, 0, HALF_H, -HALF_W, 0];
    const rf = [0, HALF_H - H, HALF_W, -H, HALF_W, 0, 0, HALF_H];
    const tf = diamond(0, -H, HALF_W, HALF_H);
    g.poly(lf).fill(variant === 1 ? shade(left, -0.06) : left);
    g.poly(rf).fill(right);
    g.poly(tf).fill(top);
    // tuğla derzleri (sol yüz)
    const line = { width: 1, color: shade(left, -0.35), alpha: 0.8 };
    for (const k of [1 / 3, 2 / 3]) {
      g.moveTo(-HALF_W, -H * k).lineTo(0, HALF_H - H * k).stroke(line);
    }
    g.moveTo(-HALF_W / 2, -H + HALF_H / 2).lineTo(-HALF_W / 2, -H * (2 / 3) + HALF_H / 2).stroke(line);
    g.moveTo(-HALF_W * 0.75, -H / 3 + HALF_H * 0.25).lineTo(-HALF_W * 0.75, HALF_H * 0.25).stroke(line);
    g.moveTo(-HALF_W * 0.25, -H / 3 + HALF_H * 0.75).lineTo(-HALF_W * 0.25, HALF_H * 0.75).stroke(line);
    // sağ yüz derzleri
    const line2 = { width: 1, color: shade(right, -0.35), alpha: 0.8 };
    for (const k of [1 / 3, 2 / 3]) g.moveTo(0, HALF_H - H * k).lineTo(HALF_W, -H * k).stroke(line2);
    g.moveTo(HALF_W / 2, HALF_H / 2 - H * (2 / 3)).lineTo(HALF_W / 2, HALF_H / 2 - H / 3).stroke(line2);
    if (variant === 1) {
      // yosun / nem lekesi
      g.ellipse(-14, -6, 7, 4).fill({ color: 0x2f5a34, alpha: 0.55 });
      g.ellipse(-20, -2, 4, 3).fill({ color: 0x5c8f3e, alpha: 0.35 });
    } else if (variant === 2) {
      // eksik tuğla / niş
      g.poly([-22, -20, -10, -14, -10, -4, -22, -10]).fill(shade(left, -0.5));
    }
    // üst yüz ışık kenarı + dış hat
    g.moveTo(-HALF_W, -H).lineTo(0, -H - HALF_H).stroke({ width: 1, color: shade(top, 0.3), alpha: 0.8 });
    g.poly([0, -H - HALF_H, HALF_W, -H, HALF_W, 0, 0, HALF_H, -HALF_W, 0, -HALF_W, -H]).stroke({ width: 1, color: theme.wallLine, alpha: 0.9 });
    g.moveTo(-HALF_W, -H).lineTo(0, HALF_H - H).lineTo(HALF_W, -H).stroke({ width: 1, color: theme.wallLine, alpha: 0.5 });
    g.moveTo(0, HALF_H - H).lineTo(0, HALF_H).stroke({ width: 1, color: theme.wallLine, alpha: 0.5 });
  });
}
export const WALL_BLOCK_H = WALL_H;

// ---------------------------------------------------------------------------
// Prop'lar

const shadowEllipse = (g: GraphicsContext, rx: number, ry: number) => g.ellipse(0, 0, rx, ry).fill({ color: INK, alpha: 0.3 });
const outline = { width: 1.25, color: INK };

export function propContext(kind: PropKind): GraphicsContext {
  return cached(`prop:${kind}`, (g) => {
    switch (kind) {
      case 'torch':
        shadowEllipse(g, 8, 4);
        g.rect(-2, -34, 4, 34).fill(0x5a4a52).stroke(outline);
        g.poly([-7, -38, 7, -38, 4, -32, -4, -32]).fill(0x8a7a78).stroke(outline);
        g.ellipse(0, -44, 5, 8).fill(0xf28c28);
        g.ellipse(0, -42, 2.5, 4.5).fill(0xf6d26a);
        break;
      case 'barrel':
        shadowEllipse(g, 13, 6);
        g.roundRect(-11, -26, 22, 26, 5).fill(0x8b5a34).stroke(outline);
        g.rect(-11, -21, 22, 3).fill(0x5a4a52);
        g.rect(-11, -8, 22, 3).fill(0x5a4a52);
        g.rect(-8, -24, 4, 22).fill({ color: 0xc08a4e, alpha: 0.5 });
        g.ellipse(0, -26, 11, 4).fill(0x6e4528).stroke(outline);
        break;
      case 'bones':
        shadowEllipse(g, 14, 6);
        g.ellipse(-4, -3, 10, 4).fill(0xc4b8a8).stroke(outline);
        g.roundRect(-12, -6, 16, 3, 1.5).fill(0xf4eedc).stroke(outline);
        g.circle(4, -9, 6).fill(0xf4eedc).stroke(outline);
        g.circle(2, -9, 1.4).fill(INK);
        g.circle(6.5, -9, 1.4).fill(INK);
        break;
      case 'crate':
        shadowEllipse(g, 14, 6);
        g.poly([-12, -14, 0, -20, 12, -14, 12, -2, 0, 4, -12, -2]).fill(0x8b5a34).stroke(outline);
        g.poly([-12, -14, 0, -20, 12, -14, 0, -8]).fill(0xc08a4e).stroke(outline);
        g.moveTo(0, -8).lineTo(0, 4).stroke(outline);
        g.moveTo(-10, -11).lineTo(-2, 1).stroke({ width: 1.5, color: 0x5e3b26 });
        g.poly([10, -1, 16, 2, 13, 5]).fill(0x8b5a34).stroke(outline);
        break;
      case 'web':
        g.ellipse(0, -1, 14, 6).fill({ color: INK, alpha: 0.12 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.moveTo(0, -12).lineTo(Math.cos(a) * 18, -12 + Math.sin(a) * 12).stroke({ width: 1, color: 0xf4eedc, alpha: 0.55 });
        }
        for (const r of [5, 10, 15]) g.ellipse(0, -12, r, r * 0.66).stroke({ width: 1, color: 0xf4eedc, alpha: 0.4 });
        g.ellipse(8, 0, 4, 2.5).fill(0x8a7a78).stroke(outline);
        break;
      case 'crystal':
        shadowEllipse(g, 12, 5);
        g.poly([-8, 0, -11, -16, -5, -26, -2, -4]).fill(0x5fb0c8).stroke(outline);
        g.poly([-3, 0, 0, -34, 6, -16, 4, 0]).fill(0x7fd6e0).stroke(outline);
        g.poly([3, 0, 10, -20, 12, -4]).fill(0x3c8aa8).stroke(outline);
        g.poly([0, -34, 2, -20, -1, -10]).fill({ color: 0xffffff, alpha: 0.5 });
        break;
      case 'rock':
        shadowEllipse(g, 15, 6);
        g.poly([-14, 0, -12, -10, -4, -16, 6, -14, 13, -6, 12, 0]).fill(0x8a7a78).stroke(outline);
        g.poly([-12, -10, -4, -16, 6, -14, -2, -9]).fill(0xc4b8a8);
        g.poly([2, 0, 6, -6, 12, -5, 12, 0]).fill(0x5a4a52);
        break;
      case 'mushroom':
        shadowEllipse(g, 12, 5);
        g.rect(-7, -14, 4, 14).fill(0xf4eedc).stroke(outline);
        g.ellipse(-5, -15, 9, 5).fill(0xb0c8a8).stroke(outline);
        g.rect(4, -9, 3, 9).fill(0xf4eedc).stroke(outline);
        g.ellipse(5.5, -10, 6, 3.5).fill(0xa3c45a).stroke(outline);
        g.circle(-8, -17, 1.4).fill(0xeaffd0);
        g.circle(-2, -16, 1.2).fill(0xeaffd0);
        break;
      case 'campfire':
        shadowEllipse(g, 14, 6);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          g.ellipse(Math.cos(a) * 11, Math.sin(a) * 5.5, 3.5, 2.5).fill(0x8a7a78).stroke(outline);
        }
        g.rect(-7, -4, 14, 3).fill(0x5e3b26);
        g.ellipse(0, -9, 6, 9).fill(0xf28c28);
        g.ellipse(0, -7, 3, 5).fill(0xf6d26a);
        break;
      case 'totem':
        shadowEllipse(g, 8, 4);
        g.rect(-2, -40, 4, 40).fill(0x8b5a34).stroke(outline);
        g.circle(0, -42, 6).fill(0xf4eedc).stroke(outline);
        g.circle(-2, -43, 1.2).fill(INK);
        g.circle(2, -43, 1.2).fill(INK);
        g.poly([-2, -30, -10, -22, -2, -24]).fill(0x8a7a78).stroke(outline);
        g.poly([2, -28, 10, -20, 2, -22]).fill(0x8a7a78).stroke(outline);
        break;
      case 'grave':
        shadowEllipse(g, 14, 6);
        g.ellipse(0, 1, 13, 5).fill(0x4a3a30);
        g.roundRect(-9, -28, 18, 28, 9).fill(0x8a8a88).stroke(outline);
        g.roundRect(-9, -28, 6, 28, 3).fill({ color: 0xc4c4bc, alpha: 0.35 });
        g.ellipse(-4, -6, 4, 2).fill({ color: 0x2f5a34, alpha: 0.7 });
        break;
      case 'cross':
        shadowEllipse(g, 10, 5);
        g.rect(-3, -34, 6, 34).fill(0x8a8a88).stroke(outline);
        g.rect(-10, -27, 20, 6).fill(0x8a8a88).stroke(outline);
        g.moveTo(1, -20).lineTo(-1, -12).lineTo(1, -6).stroke({ width: 1, color: INK });
        break;
      case 'tree':
        shadowEllipse(g, 12, 5);
        g.poly([-4, 0, -3, -26, -12, -40, -2, -32, 0, -46, 3, -30, 12, -38, 4, -24, 5, 0]).fill(0x3a2e3f).stroke(outline);
        g.moveTo(-3, -18).lineTo(-12, -24).stroke({ width: 2, color: 0x3a2e3f });
        break;
      case 'coffin':
        shadowEllipse(g, 18, 7);
        g.poly([-16, -6, 4, -16, 18, -9, 18, -1, -2, 9, -16, 2]).fill(0x5a5a58).stroke(outline);
        g.poly([-16, -6, 4, -16, 18, -9, -2, 1]).fill(0x9a9a94).stroke(outline);
        g.poly([-13, -9, 6, -18, 18, -12, -1, -3]).fill({ color: 0xb4b4ac, alpha: 0.9 }).stroke(outline);
        break;
      case 'candles':
        shadowEllipse(g, 12, 5);
        for (const [x, y, h] of [[-6, 0, 12], [3, -3, 16], [7, 3, 9]] as const) {
          g.rect(x - 2, y - h, 4, h).fill(0xf4eedc).stroke(outline);
          g.ellipse(x, y - h - 3, 2, 3.5).fill(0xd8e88a);
        }
        break;
      case 'rack':
        shadowEllipse(g, 16, 6);
        g.rect(-14, -30, 3, 30).fill(0x8b5a34).stroke(outline);
        g.rect(11, -30, 3, 30).fill(0x8b5a34).stroke(outline);
        g.rect(-14, -24, 28, 3).fill(0x8b5a34).stroke(outline);
        for (const x of [-8, -2, 4, 9]) g.rect(x, -40, 2, 38).fill(0x9fb4c7).stroke({ width: 0.75, color: INK });
        break;
      case 'chest':
        shadowEllipse(g, 15, 6);
        g.poly([-13, -12, 1, -18, 14, -12, 14, -1, 0, 5, -13, -1]).fill(0x8b5a34).stroke(outline);
        g.poly([-13, -12, 1, -18, 14, -12, 0, -6]).fill(0xc08a4e).stroke(outline);
        g.moveTo(-6, -15).lineTo(7, -9).lineTo(7, 2).stroke({ width: 2, color: 0x5a4a52 });
        g.rect(-1, -6, 3, 4).fill(0xe2b94a);
        break;
      case 'flag':
        shadowEllipse(g, 8, 4);
        g.rect(-1.5, -52, 3, 52).fill(0x5e3b26).stroke(outline);
        g.poly([1.5, -50, 20, -44, 1.5, -36]).fill(0xb23a33).stroke(outline);
        g.circle(0, -53, 2).fill(0xe2b94a);
        break;
      case 'gold':
        shadowEllipse(g, 16, 6);
        g.poly([-15, 0, -8, -10, 0, -14, 9, -10, 15, 0]).fill(0xe2b94a).stroke(outline);
        g.poly([-8, -10, 0, -14, 4, -9]).fill(0xf6dc8a);
        g.circle(-5, -4, 2).fill(0xb23a33);
        g.circle(6, -5, 2).fill(0x3c5a8c);
        break;
      case 'skull':
        shadowEllipse(g, 18, 7);
        g.poly([-16, 0, -14, -12, -2, -20, 12, -16, 18, -6, 14, 0]).fill(0xe8dfc8).stroke(outline);
        g.ellipse(2, -11, 4, 3).fill(INK);
        g.poly([10, -14, 18, -26, 14, -12]).fill(0xc4b8a8).stroke(outline);
        g.poly([-14, -1, 14, -1, 10, 3, -10, 3]).fill(0x2a2330);
        break;
      case 'egg':
        shadowEllipse(g, 12, 5);
        g.ellipse(0, 0, 12, 5).fill(0x5a2a20);
        g.ellipse(0, -14, 9, 13).fill(0x8a2a28).stroke(outline);
        g.ellipse(-3, -18, 3, 5).fill({ color: 0xe2b94a, alpha: 0.6 });
        g.moveTo(-6, -10).lineTo(-1, -14).lineTo(4, -9).stroke({ width: 1, color: 0xf28c28 });
        break;
      case 'spikes':
        shadowEllipse(g, 15, 6);
        g.poly([-14, 0, -9, -30, -4, 0]).fill(0x2a2330).stroke(outline);
        g.poly([-5, 0, 1, -42, 7, 0]).fill(0x3a2e3f).stroke(outline);
        g.poly([5, 0, 11, -22, 15, 0]).fill(0x2a2330).stroke(outline);
        g.poly([1, -42, 3, -20, -1, -10]).fill({ color: 0x8a7a78, alpha: 0.5 });
        break;
      case 'lava':
        g.ellipse(0, 0, 20, 8).fill(0x2a2330);
        g.moveTo(-16, 1).lineTo(-6, -2).lineTo(0, 2).lineTo(9, -1).lineTo(16, 1).stroke({ width: 3, color: 0xf28c28 });
        g.moveTo(-16, 1).lineTo(-6, -2).lineTo(0, 2).lineTo(9, -1).lineTo(16, 1).stroke({ width: 1, color: 0xf6d26a });
        break;
    }
  });
}

// ---------------------------------------------------------------------------
// Birimler (sağa / SE'ye bakar; SW için scale.x = -1)

/** Yer tutucu birim yüksekliği (HP çubuğu konumu için), piksel */
export function unitHeight(v: UnitVisual): number {
  const base = v.shape === 'quad' ? 22 : v.shape === 'dragon' ? 36 : 44;
  return base * v.size;
}

export function unitShadow(size: number): GraphicsContext {
  return cached(`shadow:${size.toFixed(2)}`, (g) => {
    g.ellipse(0, 0, 14 * size, 5 * size).fill({ color: INK, alpha: 0.32 });
  });
}

export function unitContext(key: string, v: UnitVisual): GraphicsContext {
  return cached(`unit:${key}`, (g) => drawUnit(g, v));
}

function drawWeapon(g: GraphicsContext, v: UnitVisual, hx: number, hy: number, s: number) {
  const steel = 0x9fb4c7;
  switch (v.weapon) {
    case 'sword':
      g.poly([hx - 1.2 * s, hy, hx + 1.2 * s, hy, hx + 2.4 * s, hy - 20 * s, hx + 1 * s, hy - 23 * s]).fill(steel).stroke({ width: 1, color: INK });
      g.rect(hx - 3.5 * s, hy - 0.5 * s, 7 * s, 2 * s).fill(0xe2b94a);
      break;
    case 'dagger':
      g.poly([hx - 1 * s, hy, hx + 1 * s, hy, hx + 1.8 * s, hy - 10 * s]).fill(steel).stroke({ width: 1, color: INK });
      break;
    case 'club':
      g.poly([hx - 1.5 * s, hy + 1 * s, hx + 1.5 * s, hy + 1 * s, hx + 5 * s, hy - 16 * s, hx - 1 * s, hy - 17 * s]).fill(0x8b5a34).stroke({ width: 1, color: INK });
      g.circle(hx + 3 * s, hy - 14 * s, 1.2 * s).fill(0xc4b8a8);
      break;
    case 'bow':
      g.moveTo(hx + 2 * s, hy - 14 * s).quadraticCurveTo(hx + 10 * s, hy, hx + 2 * s, hy + 12 * s).stroke({ width: 2 * s, color: 0x8b5a34 });
      g.moveTo(hx + 2 * s, hy - 14 * s).lineTo(hx + 2 * s, hy + 12 * s).stroke({ width: 0.75, color: 0xf4eedc });
      break;
    case 'crossbow':
      g.rect(hx - 2 * s, hy - 2 * s, 12 * s, 3 * s).fill(0x5e3b26).stroke({ width: 1, color: INK });
      g.moveTo(hx + 8 * s, hy - 8 * s).quadraticCurveTo(hx + 12 * s, hy, hx + 8 * s, hy + 7 * s).stroke({ width: 1.8 * s, color: 0x5a4a52 });
      break;
    case 'staff':
      g.rect(hx - 1 * s, hy - 26 * s, 2 * s, 36 * s).fill(0x5e3b26).stroke({ width: 1, color: INK });
      g.circle(hx, hy - 28 * s, 3.2 * s).fill(0x7fd6a8).stroke({ width: 1, color: INK });
      g.circle(hx, hy - 28 * s, 6 * s).fill({ color: 0x7fd6a8, alpha: 0.25 });
      break;
    case 'none':
      break;
  }
}

function crown(g: GraphicsContext, cx: number, cy: number, s: number) {
  g.poly([cx - 7 * s, cy, cx - 7 * s, cy - 6 * s, cx - 3.5 * s, cy - 3 * s, cx, cy - 8 * s, cx + 3.5 * s, cy - 3 * s, cx + 7 * s, cy - 6 * s, cx + 7 * s, cy])
    .fill(0xe2b94a)
    .stroke({ width: 1, color: INK });
  g.circle(cx, cy - 2 * s, 1.2 * s).fill(0xb23a33);
}

function eyes(g: GraphicsContext, v: UnitVisual, cx: number, cy: number, s: number, glow: boolean) {
  // yüz yönü göstergesi: gözler bakış (sağ) tarafına kaymış
  const r = 1.5 * s;
  if (glow) {
    g.circle(cx + 1 * s, cy, r * 2.4).fill({ color: v.eye, alpha: 0.25 });
    g.circle(cx + 5.5 * s, cy, r * 2.4).fill({ color: v.eye, alpha: 0.25 });
  }
  g.circle(cx + 1 * s, cy, r).fill(v.eye);
  g.circle(cx + 5.5 * s, cy, r).fill(v.eye);
}

function drawUnit(g: GraphicsContext, v: UnitVisual): void {
  const s = v.size;
  const out = { width: 1.4, color: INK };
  const hi = shade(v.body, 0.25);
  const lo = shade(v.body, -0.3);
  const head = v.head ?? v.body;
  const glow = v.boss || v.eye === 0x7fd6a8 || v.eye === 0xb48aff;

  switch (v.shape) {
    case 'biped': {
      // bacaklar
      g.roundRect(-6 * s, -11 * s, 5 * s, 11 * s, 2 * s).fill(shade(v.accent, -0.3)).stroke(out);
      g.roundRect(1.5 * s, -11 * s, 5 * s, 11 * s, 2 * s).fill(shade(v.accent, -0.2)).stroke(out);
      // pelerin (arka)
      if (v.category === 'kahraman' || v.boss) g.poly([-9 * s, -30 * s, -13 * s, -8 * s, -4 * s, -10 * s]).fill(v.category === 'kahraman' ? 0xb23a33 : shade(v.accent, -0.2)).stroke(out);
      // gövde
      g.roundRect(-9 * s, -31 * s, 18 * s, 22 * s, 6 * s).fill(v.body).stroke(out);
      g.roundRect(-9 * s, -31 * s, 6 * s, 20 * s, 3 * s).fill({ color: hi, alpha: 0.6 });
      g.roundRect(3 * s, -29 * s, 6 * s, 18 * s, 3 * s).fill({ color: lo, alpha: 0.5 });
      // kemer / yelek
      g.rect(-9 * s, -15 * s, 18 * s, 3 * s).fill(v.accent);
      if (v.boss) {
        g.ellipse(-8 * s, -29 * s, 5 * s, 3.5 * s).fill(v.accent).stroke(out);
        g.ellipse(8 * s, -29 * s, 5 * s, 3.5 * s).fill(v.accent).stroke(out);
      }
      // baş
      g.circle(1 * s, -38 * s, 8 * s).fill(head).stroke(out);
      g.circle(-1.5 * s, -40.5 * s, 3.5 * s).fill({ color: shade(head, 0.3), alpha: 0.5 });
      if (v.category === 'kahraman') g.poly([-7 * s, -40 * s, -4 * s, -47 * s, 6 * s, -46 * s, 8 * s, -41 * s, 2 * s, -43 * s]).fill(0x5e3b26).stroke(out);
      if (v.head !== undefined && v.category !== 'kahraman') g.poly([-8 * s, -36 * s, -6 * s, -46 * s, 4 * s, -47 * s, 9 * s, -42 * s, 1 * s, -44 * s, -3 * s, -36 * s]).fill(v.accent).stroke(out);
      eyes(g, v, 1 * s, -38 * s, s, glow);
      if (v.boss) crown(g, 1 * s, -45 * s, s);
      // el + silah (bakış tarafında)
      drawWeapon(g, v, 10 * s, -18 * s, s);
      g.circle(10 * s, -18 * s, 2.6 * s).fill(head).stroke(out);
      break;
    }
    case 'quad': {
      // kuyruk
      g.moveTo(-12 * s, -8 * s).quadraticCurveTo(-24 * s, -6 * s, -22 * s, -16 * s).stroke({ width: 2 * s, color: v.accent });
      // bacaklar
      for (const x of [-9, -4, 5, 10]) g.roundRect(x * s - 1.5 * s, -6 * s, 3.5 * s, 6 * s, 1.5 * s).fill(lo).stroke(out);
      g.ellipse(0, -11 * s, 14 * s, 7.5 * s).fill(v.body).stroke(out);
      g.ellipse(-3 * s, -14 * s, 8 * s, 3 * s).fill({ color: hi, alpha: 0.6 });
      // baş
      g.ellipse(14 * s, -15 * s, 7 * s, 6 * s).fill(v.body).stroke(out);
      g.poly([9 * s, -19 * s, 11 * s, -26 * s, 14 * s, -20 * s]).fill(v.accent).stroke(out);
      g.poly([20 * s, -15 * s, 25 * s, -13 * s, 20 * s, -11 * s]).fill(shade(v.body, -0.1)).stroke(out);
      g.circle(16 * s, -16.5 * s, 1.5 * s).fill(v.eye);
      g.circle(16 * s, -16.5 * s, 3 * s).fill({ color: v.eye, alpha: 0.25 });
      break;
    }
    case 'ghost': {
      g.poly([
        -10 * s, -20 * s, -11 * s, -4 * s, -6 * s, -8 * s, -2 * s, -2 * s, 2 * s, -7 * s, 6 * s, -1 * s, 10 * s, -6 * s, 11 * s, -20 * s,
      ]).fill({ color: v.body, alpha: 0.75 });
      g.circle(0, -26 * s, 11 * s).fill({ color: v.body, alpha: 0.8 });
      g.circle(-3 * s, -29 * s, 5 * s).fill({ color: 0xffffff, alpha: 0.25 });
      g.ellipse(2 * s, -27 * s, 2 * s, 3 * s).fill(INK);
      g.ellipse(7 * s, -27 * s, 2 * s, 3 * s).fill(INK);
      g.ellipse(5 * s, -20 * s, 2.5 * s, 2 * s).fill({ color: INK, alpha: 0.7 });
      break;
    }
    case 'robed': {
      g.poly([-12 * s, 0, -7 * s, -30 * s, 7 * s, -30 * s, 12 * s, 0]).fill(v.body).stroke(out);
      g.poly([-12 * s, 0, -7 * s, -30 * s, -3 * s, -30 * s, -6 * s, 0]).fill({ color: hi, alpha: 0.4 });
      g.rect(-10 * s, -14 * s, 20 * s, 2.5 * s).fill(0xe2b94a);
      // kapüşon
      g.circle(1 * s, -36 * s, 9 * s).fill(v.accent).stroke(out);
      g.circle(3 * s, -35 * s, 6 * s).fill(0x1b1626);
      eyes(g, v, 0.5 * s, -35.5 * s, s * 0.8, true);
      if (v.boss) crown(g, 1 * s, -44 * s, s);
      drawWeapon(g, v, 12 * s, -14 * s, s);
      g.circle(12 * s, -16 * s, 2.5 * s).fill(0xe8e0d0).stroke(out);
      break;
    }
    case 'dragon': {
      // kuyruk
      g.poly([-12 * s, -10 * s, -30 * s, -4 * s, -34 * s, -12 * s, -12 * s, -16 * s]).fill(lo).stroke(out);
      // arka kanat
      g.poly([-4 * s, -22 * s, -18 * s, -48 * s, -6 * s, -42 * s, 4 * s, -24 * s]).fill(shade(v.body, -0.4)).stroke(out);
      for (const x of [-10, -3, 6, 12]) g.roundRect(x * s - 2 * s, -7 * s, 4.5 * s, 7 * s, 2 * s).fill(lo).stroke(out);
      g.ellipse(0, -14 * s, 16 * s, 10 * s).fill(v.body).stroke(out);
      g.ellipse(2 * s, -10 * s, 11 * s, 5 * s).fill(v.accent);
      // boyun + baş
      g.poly([8 * s, -20 * s, 14 * s, -32 * s, 20 * s, -30 * s, 16 * s, -16 * s]).fill(v.body).stroke(out);
      g.ellipse(20 * s, -33 * s, 8 * s, 5.5 * s).fill(v.body).stroke(out);
      g.poly([24 * s, -34 * s, 31 * s, -31 * s, 24 * s, -29 * s]).fill(shade(v.body, -0.15)).stroke(out);
      g.poly([15 * s, -37 * s, 10 * s, -45 * s, 18 * s, -38 * s]).fill(v.accent).stroke(out);
      g.circle(21 * s, -34.5 * s, 1.6 * s).fill(v.eye);
      g.circle(21 * s, -34.5 * s, 3.5 * s).fill({ color: v.eye, alpha: 0.3 });
      // ön kanat
      g.poly([0, -22 * s, 6 * s, -52 * s, 14 * s, -40 * s, 10 * s, -22 * s]).fill(shade(v.body, -0.15)).stroke(out);
      g.moveTo(6 * s, -52 * s).lineTo(4 * s, -22 * s).stroke({ width: 1, color: INK, alpha: 0.6 });
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Efekt şekilleri

export function sparkContext(): GraphicsContext {
  return cached('fx:spark', (g) => {
    g.poly([0, -5, 1.2, -1.2, 5, 0, 1.2, 1.2, 0, 5, -1.2, 1.2, -5, 0, -1.2, -1.2]).fill(0xffffff);
  });
}

export function ringContext(): GraphicsContext {
  return cached('fx:ring', (g) => {
    g.ellipse(0, 0, 20, 10).stroke({ width: 3, color: 0xffffff });
  });
}

export function slashContext(): GraphicsContext {
  return cached('fx:slash', (g) => {
    g.moveTo(-12, -14).quadraticCurveTo(6, -10, 10, 10).stroke({ width: 3, color: 0xffffff, alpha: 0.9 });
    g.moveTo(-8, -14).quadraticCurveTo(8, -6, 12, 8).stroke({ width: 1.5, color: 0xffffff, alpha: 0.5 });
  });
}

export function beamContext(): GraphicsContext {
  return cached('fx:beam', (g) => {
    g.rect(-10, -90, 20, 90).fill({ color: 0xffffff, alpha: 0.35 });
    g.rect(-4, -90, 8, 90).fill({ color: 0xffffff, alpha: 0.6 });
  });
}

export function lootGemContext(): GraphicsContext {
  return cached('fx:gem', (g) => {
    g.poly([0, -7, 6, 0, 0, 7, -6, 0]).fill(0xffffff).stroke({ width: 1.2, color: INK });
    g.poly([0, -7, 6, 0, 0, 0]).fill({ color: 0xffffff, alpha: 0.6 });
  });
}
