/**
 * Sahnedeki tek birim (kahraman veya düşman). Sprite sheet varsa onu, yoksa yer tutucu Graphics çizer.
 * Görsel durum (konum, animasyon, HP gösterimi) simülasyondan bağımsız ara değerlenir;
 * gerçek değerler olaylardan (hit/kill) ve periyodik senkrondan gelir.
 * update() içinde tahsis yapılmaz.
 */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { depthKey, easeOutCubic, gridToScreen, LAYER, type Point } from './iso';
import { unitContext, unitHeight, unitShadow } from './placeholder';
import type { LoadedSheet } from './AssetRegistry';
import { frameAt, hitTimeMs, normalizedAnchor, resolveDirection, type AnimDef, type Direction } from './sheet';
import type { UnitVisual } from './themes';

export type UnitAnim = 'idle' | 'walk' | 'attack' | 'hurt' | 'death';

const HURT_FLASH_MS = 160;
const LUNGE_MS = 260;
const PLACEHOLDER_IMPACT_MS = 110;
const DEATH_FADE_MS = 700;
const SHEET_CORPSE_MS = 1100;
const FLASH_TINT = 0xffa89c;

const tmp: Point = { x: 0, y: 0 };

export class UnitView extends Container {
  readonly fighterId: string;
  readonly visual: UnitVisual;
  readonly sheet: LoadedSheet | null;
  readonly heightPx: number;

  /** ızgara konumu */
  gx = 0;
  gy = 0;
  private fromX = 0;
  private fromY = 0;
  private toX = 0;
  private toY = 0;
  private moveT = 1;
  private moveDur = 1;

  facing: Direction = 'SE';
  private anim: UnitAnim = 'idle';
  private animT = 0;
  private time = Math.random() * 1000;

  hp = 1;
  maxHp = 1;
  private shownHp = 1;
  private lastBarRatio = -1;

  private hurtT = 0;
  private lungeT = 1;
  private lungeDx = 0;
  private lungeDy = 0;
  dying = false;
  private vanishing = false;
  private deadT = 0;
  /** Tamamen kayboldu (sahneden çıkarılabilir) */
  gone = false;
  /** Sahneden yürüyerek çıkıyor (geri çekilme) */
  leaving = false;

  private readonly body = new Container();
  private readonly gfx: Graphics | null = null;
  private readonly sprite: Sprite | null = null;
  private readonly hpBar = new Container();
  private readonly hpFill: Sprite;
  private readonly hpBack: Sprite;
  private readonly barW: number;
  private readonly baseScale: number;

  constructor(fighterId: string, visual: UnitVisual, sheet: LoadedSheet | null, visualKey: string) {
    super();
    this.fighterId = fighterId;
    this.visual = visual;
    this.sheet = sheet;
    this.baseScale = sheet ? visual.sheetScale : 1;

    if (sheet) {
      const a = normalizedAnchor(sheet.meta);
      const sp = new Sprite(firstTexture(sheet));
      sp.anchor.set(a.x, a.y);
      this.sprite = sp;
      this.body.addChild(sp);
      // Sheet'teki karakter yüksekliği ≈ anchor.y - kare yüksekliğinin ~%28'i (baş üstü boşluk)
      this.heightPx = (sheet.meta.anchor.y - sheet.meta.frameHeight * 0.28) * this.baseScale;
    } else {
      this.addChild(new Graphics(unitShadow(visual.size)));
      this.gfx = new Graphics(unitContext(visualKey, visual));
      this.body.addChild(this.gfx);
      this.heightPx = unitHeight(visual);
    }
    this.addChild(this.body);

    // HP çubuğu
    this.barW = visual.boss ? 64 : 34;
    const border = new Sprite(Texture.WHITE);
    border.tint = 0x1b1626;
    border.width = this.barW + 2;
    border.height = 6;
    border.position.set(-this.barW / 2 - 1, -1);
    this.hpBack = new Sprite(Texture.WHITE);
    this.hpBack.tint = 0x3a2e3f;
    this.hpBack.width = this.barW;
    this.hpBack.height = 4;
    this.hpBack.position.set(-this.barW / 2, 0);
    this.hpFill = new Sprite(Texture.WHITE);
    this.hpFill.tint = fighterId === 'hero' ? 0x5cc25c : visual.boss ? 0xc04ae0 : 0xd0453a;
    this.hpFill.height = 4;
    this.hpFill.position.set(-this.barW / 2, 0);
    this.hpBar.addChild(border, this.hpBack, this.hpFill);
    this.hpBar.y = -this.heightPx - 12;
    this.addChild(this.hpBar);
    this.applyFacing();
  }

  setHp(hp: number, maxHp: number, snap = false): void {
    this.hp = Math.max(0, hp);
    this.maxHp = Math.max(1, maxHp);
    if (snap) this.shownHp = this.hp;
  }

  /** Anında konumlandır */
  place(gx: number, gy: number): void {
    this.gx = this.fromX = this.toX = gx;
    this.gy = this.fromY = this.toY = gy;
    this.moveT = 1;
    this.syncPosition();
  }

  /** Yürüyerek git */
  walkTo(gx: number, gy: number, ms: number): void {
    this.fromX = this.gx;
    this.fromY = this.gy;
    this.toX = gx;
    this.toY = gy;
    this.moveT = 0;
    this.moveDur = Math.max(1, ms);
    if (!this.dying) this.play('walk');
  }

  get moving(): boolean {
    return this.moveT < 1;
  }

  setFacing(d: Direction): void {
    if (this.facing === d) return;
    this.facing = d;
    this.applyFacing();
  }

  /** Hedefe doğru atılma + saldırı animasyonu. Vuruşun görüneceği gecikmeyi (ms) döndürür. */
  attack(targetX: number, targetY: number): number {
    if (this.dying) return 0;
    gridToScreen(this.gx, this.gy, tmp);
    const sx = tmp.x;
    const sy = tmp.y;
    gridToScreen(targetX, targetY, tmp);
    let dx = tmp.x - sx;
    let dy = tmp.y - sy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    this.lungeDx = dx;
    this.lungeDy = dy;
    this.lungeT = 0;
    if (!this.moving) this.play('attack');
    if (this.sheet) {
      const a = this.sheet.meta.animations.attack;
      return a ? hitTimeMs(a) : PLACEHOLDER_IMPACT_MS;
    }
    return PLACEHOLDER_IMPACT_MS;
  }

  hurt(): void {
    if (this.dying) return;
    this.hurtT = HURT_FLASH_MS;
    if (this.sheet && !this.moving && this.anim !== 'attack') this.play('hurt');
  }

  die(): void {
    if (this.dying) return;
    this.dying = true;
    this.deadT = 0;
    this.hp = 0;
    this.hurtT = HURT_FLASH_MS;
    this.play('death');
  }

  /** Ölüm animasyonu olmadan solarak kaybol (geri çekilme / kahraman düşünce düşmanlar) */
  vanish(): void {
    if (this.dying) return;
    this.dying = true;
    this.vanishing = true;
    this.deadT = 0;
  }

  /** Ölümden geri getir (kahraman iyileşince) */
  revive(): void {
    this.dying = false;
    this.vanishing = false;
    this.gone = false;
    this.leaving = false;
    this.deadT = 0;
    this.alpha = 1;
    this.body.rotation = 0;
    this.body.scale.y = 1;
    this.hpBar.visible = true;
    this.play('idle');
  }

  private play(a: UnitAnim): void {
    if (this.anim === a && a !== 'attack' && a !== 'hurt') return;
    this.anim = a;
    this.animT = 0;
  }

  private applyFacing(): void {
    let mirror = this.facing === 'SW' || this.facing === 'NW';
    if (this.sheet) mirror = resolveDirection(this.sheet.meta, this.facing).mirror;
    this.body.scale.x = (mirror ? -1 : 1) * this.baseScale;
    this.body.scale.y = this.baseScale;
  }

  private syncPosition(): void {
    gridToScreen(this.gx, this.gy, tmp);
    this.x = tmp.x;
    this.y = tmp.y;
    this.zIndex = depthKey(tmp.y, LAYER.unit, tmp.x);
  }

  update(dt: number): void {
    this.time += dt;
    this.animT += dt;

    // hareket
    if (this.moveT < 1) {
      this.moveT = Math.min(1, this.moveT + dt / this.moveDur);
      const k = this.leaving ? this.moveT : easeOutCubic(this.moveT);
      this.gx = this.fromX + (this.toX - this.fromX) * k;
      this.gy = this.fromY + (this.toY - this.fromY) * k;
      this.syncPosition();
      if (this.moveT >= 1) {
        if (this.leaving) this.gone = true;
        else if (!this.dying) this.play('idle');
      }
    }

    // atılma (lunge): 0→zirve→0
    let ox = 0;
    let oy = 0;
    if (this.lungeT < 1) {
      this.lungeT = Math.min(1, this.lungeT + dt / LUNGE_MS);
      const p = this.lungeT < 0.4 ? this.lungeT / 0.4 : 1 - (this.lungeT - 0.4) / 0.6;
      const dist = (this.sheet ? 6 : 13) * this.visual.size * Math.sin((p * Math.PI) / 2);
      ox = this.lungeDx * dist;
      oy = this.lungeDy * dist;
    }

    // vuruş parlaması + geri tepme
    if (this.hurtT > 0) {
      this.hurtT -= dt;
      const on = this.hurtT > 0;
      const tint = on ? FLASH_TINT : 0xffffff;
      if (this.sprite) this.sprite.tint = tint;
      if (this.gfx) this.gfx.tint = tint;
      if (on) ox -= this.lungeDirSign() * 2;
    }

    // yer tutucu: nefes / yürüme sallantısı
    let bob = 0;
    if (!this.dying) {
      if (this.anim === 'walk') bob = -Math.abs(Math.sin(this.time * 0.018)) * 2.5;
      else if (this.visual.shape === 'ghost') bob = -4 + Math.sin(this.time * 0.003) * 2;
      else if (!this.sheet) bob = Math.sin(this.time * 0.004) * 0.8;
    }
    this.body.x = ox;
    this.body.y = oy + bob;

    // sheet karesi
    if (this.sprite && this.sheet) this.updateSheetFrame();
    else if (this.anim === 'attack' && this.animT > LUNGE_MS) this.play('idle');
    else if (this.anim === 'hurt' && this.animT > HURT_FLASH_MS) this.play('idle');

    // ölüm
    if (this.dying) {
      this.deadT += dt;
      this.hpBar.visible = false;
      if (this.vanishing) {
        this.alpha = Math.max(0, 1 - this.deadT / 1200);
        if (this.alpha <= 0) this.gone = true;
      } else if (this.sheet) {
        // Kahramanın cesedi kalır (iyileşme ekranı arkasında); düşmanlarınki solar.
        if (this.fighterId === 'hero') {
          /* ceset kalıcı */
        } else if (this.deadT > SHEET_CORPSE_MS) this.alpha = Math.max(0, 1 - (this.deadT - SHEET_CORPSE_MS) / DEATH_FADE_MS);
        if (this.fighterId !== 'hero' && this.deadT > SHEET_CORPSE_MS + DEATH_FADE_MS) this.gone = true;
      } else {
        const k = Math.min(1, this.deadT / DEATH_FADE_MS);
        this.body.rotation = -k * 1.2 * (this.body.scale.x < 0 ? -1 : 1);
        this.body.scale.y = this.baseScale * (1 - 0.35 * k);
        this.alpha = 1 - k;
        if (k >= 1) this.gone = true;
      }
    }

    // HP çubuğu (yalnızca değişince yeniden boyutlanır)
    if (this.shownHp !== this.hp) {
      const diff = this.hp - this.shownHp;
      const step = Math.max(Math.abs(diff) * Math.min(1, dt / 120), this.maxHp * 0.002);
      this.shownHp = Math.abs(diff) <= step ? this.hp : this.shownHp + Math.sign(diff) * step;
    }
    const ratio = Math.max(0, Math.min(1, this.shownHp / this.maxHp));
    if (ratio !== this.lastBarRatio) {
      this.lastBarRatio = ratio;
      this.hpFill.width = this.barW * ratio;
    }
  }

  private lungeDirSign(): number {
    return this.facing === 'SW' || this.facing === 'NW' ? -1 : 1;
  }

  private updateSheetFrame(): void {
    const sheet = this.sheet!;
    let name: UnitAnim = this.anim;
    let def: AnimDef | undefined = sheet.meta.animations[name];
    if (!def) {
      name = 'idle';
      def = sheet.meta.animations[name];
    }
    if (!def) return;
    const dur = (def.frames * 1000) / def.fps;
    if (!def.loop && this.animT >= dur && (name === 'attack' || name === 'hurt')) {
      this.play(this.moving ? 'walk' : 'idle');
      return this.updateSheetFrame();
    }
    const dir = resolveDirection(sheet.meta, this.facing).index;
    const frames = sheet.textures[name]?.[dir];
    if (!frames || frames.length === 0) return;
    const f = frameAt(def, this.animT);
    const tex = frames[Math.min(f, frames.length - 1)]!;
    if (this.sprite!.texture !== tex) this.sprite!.texture = tex;
  }
}

function firstTexture(sheet: LoadedSheet): Texture {
  const idle = sheet.textures.idle ?? Object.values(sheet.textures)[0];
  return idle?.[0]?.[0] ?? Texture.EMPTY;
}
