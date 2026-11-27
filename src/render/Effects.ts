/**
 * Havuzlu efektler: hasar sayıları (BitmapText), kıvılcımlar, halkalar, kılıç izi, loot mücevheri, ışık sütunu.
 * Tüm nesneler başlangıçta oluşturulur; update() tahsis yapmaz. Havuz doluysa en eski efekt yeniden kullanılır.
 */
import { BitmapFont, BitmapText, Container, Graphics, type GraphicsContext } from 'pixi.js';
import { beamContext, lootGemContext, ringContext, slashContext, sparkContext } from './placeholder';

export const FX_FONT = 'IdlerFx';
const FONT_SIZE = 32;
const FX_CHARS =
  '0123456789+-!.,:%/ abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZçğıöşüÇĞİÖŞÜ';

let fontInstalled = false;
export function installFxFont(): void {
  if (fontInstalled) return;
  fontInstalled = true;
  BitmapFont.install({
    name: FX_FONT,
    chars: FX_CHARS,
    resolution: 2,
    padding: 4,
    style: {
      fontFamily: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
      fontSize: FONT_SIZE,
      fontWeight: 'bold',
      fill: 0xffffff,
      stroke: { color: 0x1b1626, width: 6, join: 'round' },
    },
  });
}

interface Fx<T extends Container> {
  obj: T;
  active: boolean;
  t: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  s0: number;
  s1: number;
  /** solmaya başlama oranı (0..1) */
  fade: number;
  spin: number;
  born: number;
}

class Pool<T extends Container> {
  private readonly items: Fx<T>[] = [];
  private cursor = 0;

  constructor(parent: Container, size: number, make: () => T) {
    for (let i = 0; i < size; i++) {
      const obj = make();
      obj.visible = false;
      parent.addChild(obj);
      this.items.push({ obj, active: false, t: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, gravity: 0, s0: 1, s1: 1, fade: 0.6, spin: 0, born: 0 });
    }
  }

  spawn(x: number, y: number, life: number): Fx<T> {
    let fx: Fx<T> | undefined;
    for (let i = 0; i < this.items.length; i++) {
      const c = this.items[(this.cursor + i) % this.items.length]!;
      if (!c.active) {
        fx = c;
        this.cursor = (this.cursor + i + 1) % this.items.length;
        break;
      }
    }
    if (!fx) {
      fx = this.items[this.cursor]!;
      this.cursor = (this.cursor + 1) % this.items.length;
    }
    fx.active = true;
    fx.t = 0;
    fx.life = life;
    fx.x = x;
    fx.y = y;
    fx.vx = fx.vy = fx.gravity = fx.spin = 0;
    fx.s0 = fx.s1 = 1;
    fx.fade = 0.6;
    fx.obj.visible = true;
    fx.obj.alpha = 1;
    fx.obj.rotation = 0;
    fx.obj.position.set(x, y);
    fx.obj.scale.set(1);
    return fx;
  }

  update(dt: number): void {
    const s = dt / 1000;
    for (const fx of this.items) {
      if (!fx.active) continue;
      fx.t += dt;
      const k = fx.t / fx.life;
      if (k >= 1) {
        fx.active = false;
        fx.obj.visible = false;
        continue;
      }
      fx.vy += fx.gravity * s;
      fx.x += fx.vx * s;
      fx.y += fx.vy * s;
      fx.obj.position.set(fx.x, fx.y);
      const sc = fx.s0 + (fx.s1 - fx.s0) * (k < 0.15 ? k / 0.15 : 1);
      fx.obj.scale.set(sc);
      fx.obj.alpha = k < fx.fade ? 1 : 1 - (k - fx.fade) / (1 - fx.fade);
      if (fx.spin) fx.obj.rotation += fx.spin * s;
    }
  }

  get activeCount(): number {
    let n = 0;
    for (const fx of this.items) if (fx.active) n++;
    return n;
  }

  clear(): void {
    for (const fx of this.items) {
      fx.active = false;
      fx.obj.visible = false;
    }
  }
}

const gfx = (ctx: GraphicsContext) => () => new Graphics(ctx);

export class Effects {
  readonly layer = new Container();
  private readonly texts: Pool<BitmapText>;
  private readonly sparks: Pool<Graphics>;
  private readonly rings: Pool<Graphics>;
  private readonly slashes: Pool<Graphics>;
  private readonly gems: Pool<Graphics>;
  private readonly beams: Pool<Graphics>;

  constructor() {
    installFxFont();
    this.layer.zIndex = 1e9; // her şeyin üstünde
    this.layer.eventMode = 'none';
    this.beams = new Pool(this.layer, 3, gfx(beamContext()));
    this.rings = new Pool(this.layer, 8, gfx(ringContext()));
    this.slashes = new Pool(this.layer, 8, gfx(slashContext()));
    this.sparks = new Pool(this.layer, 64, gfx(sparkContext()));
    this.gems = new Pool(this.layer, 6, gfx(lootGemContext()));
    this.texts = new Pool(this.layer, 28, () => {
      const t = new BitmapText({ text: '0', style: { fontFamily: FX_FONT, fontSize: FONT_SIZE } });
      t.anchor.set(0.5, 1);
      return t;
    });
  }

  /** Hasar sayısı. kind: 'dealt' (kahraman vurdu), 'taken' (kahraman yedi) */
  damage(x: number, y: number, amount: number, crit: boolean, kind: 'dealt' | 'taken'): void {
    const fx = this.texts.spawn(x + (Math.random() - 0.5) * 14, y, crit ? 1100 : 850);
    fx.obj.text = crit ? `${amount}!` : String(amount);
    fx.obj.tint = crit ? 0xffb12e : kind === 'taken' ? 0xff6a5a : 0xffffff;
    const base = crit ? 0.72 : 0.46;
    fx.s0 = base * (crit ? 1.9 : 1.3);
    fx.s1 = base;
    fx.vx = (Math.random() - 0.5) * 30;
    fx.vy = crit ? -95 : -75;
    fx.gravity = 90;
    fx.fade = 0.55;
    fx.obj.scale.set(fx.s0);
  }

  /** Genel yüzen yazı (altın, seviye, bilgi) */
  label(x: number, y: number, text: string, color: number, scale = 0.42, life = 1300): void {
    const fx = this.texts.spawn(x, y, life);
    fx.obj.text = text;
    fx.obj.tint = color;
    fx.s0 = scale * 1.2;
    fx.s1 = scale;
    fx.vy = -38;
    fx.fade = 0.6;
    fx.obj.scale.set(fx.s0);
  }

  slash(x: number, y: number, flip: boolean, color = 0xffffff): void {
    const fx = this.slashes.spawn(x, y, 220);
    fx.obj.tint = color;
    fx.s0 = 0.7;
    fx.s1 = 1.1;
    fx.fade = 0.3;
    fx.obj.scale.x = flip ? -1 : 1;
  }

  burst(x: number, y: number, color: number, count: number, speed = 90): void {
    for (let i = 0; i < count; i++) {
      const fx = this.sparks.spawn(x, y, 500 + Math.random() * 400);
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      fx.vx = Math.cos(a) * v;
      fx.vy = Math.sin(a) * v * 0.6 - 40;
      fx.gravity = 120;
      fx.s0 = 0.9;
      fx.s1 = 0.4 + Math.random() * 0.4;
      fx.spin = (Math.random() - 0.5) * 8;
      fx.fade = 0.4;
      fx.obj.tint = color;
    }
  }

  ring(x: number, y: number, color: number, life = 700, to = 2.4): void {
    const fx = this.rings.spawn(x, y, life);
    fx.s0 = 0.3;
    fx.s1 = to;
    fx.fade = 0.2;
    fx.obj.tint = color;
  }

  /** Loot: nadirlik renginde yükselen mücevher + kıvılcım; nadir+ için ışık sütunu */
  loot(x: number, y: number, color: number, rarity: number): void {
    const g = this.gems.spawn(x, y - 10, 1400);
    g.obj.tint = color;
    g.vy = -30;
    g.s0 = 1.6;
    g.s1 = 1 + rarity * 0.15;
    g.spin = 1.5;
    g.fade = 0.7;
    this.burst(x, y - 12, color, 6 + rarity * 3, 70 + rarity * 15);
    if (rarity >= 2) {
      const b = this.beams.spawn(x, y + 4, 1300);
      b.obj.tint = color;
      b.s0 = 0.6;
      b.s1 = 1;
      b.fade = 0.4;
    }
  }

  levelUp(x: number, y: number, level: number): void {
    const b = this.beams.spawn(x, y + 4, 1500);
    b.obj.tint = 0xffd66a;
    b.s0 = 0.5;
    b.s1 = 1.15;
    b.fade = 0.5;
    this.ring(x, y, 0xffd66a, 900, 2.8);
    this.ring(x, y, 0xfff2c0, 700, 1.8);
    this.burst(x, y - 20, 0xffd66a, 16, 120);
    this.label(x, y - 70, `SEVİYE ${level}!`, 0xffd66a, 0.6, 1800);
  }

  update(dt: number): void {
    this.texts.update(dt);
    this.sparks.update(dt);
    this.rings.update(dt);
    this.slashes.update(dt);
    this.gems.update(dt);
    this.beams.update(dt);
  }

  get activeCount(): number {
    return this.texts.activeCount + this.sparks.activeCount + this.rings.activeCount + this.slashes.activeCount + this.gems.activeCount + this.beams.activeCount;
  }

  clear(): void {
    this.texts.clear();
    this.sparks.clear();
    this.rings.clear();
    this.slashes.clear();
    this.gems.clear();
    this.beams.clear();
  }
}
