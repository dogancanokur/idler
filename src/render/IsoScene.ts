/**
 * PixiJS izometrik dungeon sahnesi.
 *
 * - Animasyonlar EventBus olaylarıyla sürülür (hit/kill/loot/levelUp/waveStart/heroDeath...).
 *   Simülasyon durumu otoriterdir; sahne yalnızca görsel ara değerleme yapar.
 * - `controller.addLoopHook` ile pencere gizlenince Pixi ticker'ı tamamen durur. Ön planda en fazla 30 FPS.
 * - Kare döngüsünde tahsis yapılmaz (efektler havuzlu).
 */
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { GameController } from '../app/GameController';
import { derivedStats, ENEMIES, getDungeon, type GameState, type SequencedEvent } from '../core';
import { AssetRegistry } from './AssetRegistry';
import { Effects } from './Effects';
import {
  buildRoom,
  depthKey,
  enemyEntry,
  enemySlot,
  gridToScreen,
  HERO_ENTRY,
  HERO_SLOT,
  LAYER,
  roomBounds,
  type Point,
} from './iso';
import { floorTile, propContext, wallBlock, WALL_BLOCK_H } from './placeholder';
import {
  enemyVisual,
  floorAssetId,
  HERO_VISUAL,
  RARITY_HEX,
  THEME_IDS,
  THEMES,
  themeFor,
  wallAssetId,
  type ThemeDef,
  type ThemeId,
} from './themes';
import { UnitView } from './UnitView';

export const MAX_FPS = 30;
/** Odayı sığdıran ölçeğin üstüne yakınlaştırma */
const CAMERA_ZOOM = 1.3;
/** Kameranın ortaladığı ızgara noktası (kahraman ile düşmanların ortası) */
const CAMERA_FOCUS: Readonly<Point> = { x: 4.6, y: 4.4 };
const HERO_WALK_MS = 900;
const ENEMY_WALK_MS = 650;
const IMPACT_QUEUE = 48;
const MOTES = 18;

interface Impact {
  active: boolean;
  at: number;
  targetId: string;
  damage: number;
  crit: boolean;
  hp: number;
  byHero: boolean;
  kill: boolean;
}

interface Light {
  sprite: Sprite;
  base: number;
  phase: number;
}

interface Mote {
  g: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface SceneStats {
  /** Çizilen kare sayısı (ticker durunca artmaz) */
  frames: number;
  running: boolean;
  units: number;
  effects: number;
  theme: ThemeId;
  heroSheet: boolean;
}

const tmp: Point = { x: 0, y: 0 };

export class IsoScene {
  readonly app = new Application();
  private registry!: AssetRegistry;
  private controller!: GameController;
  private host!: HTMLElement;

  private readonly world = new Container();
  private readonly floorLayer = new Container();
  private readonly sorted = new Container();
  private readonly lightLayer = new Container();
  private effects!: Effects;
  private vignette!: Sprite;
  private readonly moteLayer = new Container();
  private readonly motes: Mote[] = [];
  private lights: Light[] = [];

  private theme: ThemeDef = THEMES.mahzen;
  private hero: UnitView | null = null;
  private readonly enemies = new Map<string, UnitView>();
  private readonly impacts: Impact[] = [];
  private lastKill: Point = { x: 6.5, y: 3.5 };
  private now = 0;
  private lastHitDelay = 100;
  private frames = 0;
  private running = false;
  private disposers: Array<() => void> = [];
  private glowTex: Texture | null = null;
  private destroyed = false;

  static async create(host: HTMLElement, controller: GameController): Promise<IsoScene> {
    const s = new IsoScene();
    await s.init(host, controller);
    return s;
  }

  private async init(host: HTMLElement, controller: GameController): Promise<void> {
    this.host = host;
    this.controller = controller;
    const [registry] = await Promise.all([
      AssetRegistry.create(),
      this.app.init({
        resizeTo: host,
        autoDensity: true,
        resolution: Math.min(2, window.devicePixelRatio || 1),
        antialias: true,
        backgroundAlpha: 0,
        autoStart: false,
        sharedTicker: false,
        preference: 'webgl',
        powerPreference: 'low-power',
      }),
    ]);
    this.registry = registry;
    // Kahraman + mevcut düşman sheet'leri (manifest'te olanlar) önceden yüklenir.
    await this.preloadUnits();

    this.app.ticker.maxFPS = MAX_FPS;
    this.app.ticker.add(this.onFrame);
    host.appendChild(this.app.canvas);
    this.app.canvas.style.display = 'block';

    this.floorLayer.zIndex = -1e9;
    this.sorted.sortableChildren = true;
    this.lightLayer.zIndex = 1e8;
    this.lightLayer.blendMode = 'add';
    this.world.sortableChildren = true;
    this.effects = new Effects();
    this.world.addChild(this.floorLayer, this.sorted, this.lightLayer, this.effects.layer);
    this.vignette = new Sprite(makeVignetteTexture());
    this.app.stage.addChild(this.world, this.moteLayer, this.vignette);
    this.app.stage.eventMode = 'none';
    this.makeMotes();

    this.disposers.push(controller.bus.on(this.onEvent));
    this.disposers.push(controller.subscribe(this.onNotify));
    const ro = new ResizeObserver(() => this.app.queueResize());
    ro.observe(host);
    this.disposers.push(() => ro.disconnect());
    this.app.renderer.on('resize', this.layout);
    this.disposers.push(() => this.app.renderer.off('resize', this.layout));

    this.resync();
    this.layout();
    // Görünürlükle başla/dur (görünürse hemen başlar)
    this.disposers.push(
      controller.addLoopHook({
        start: () => this.start(),
        stop: () => this.stop(),
      }),
    );
  }

  private async preloadUnits(): Promise<void> {
    const jobs: Promise<unknown>[] = [this.registry.loadSheet('kahraman', 'kahraman')];
    const seen = new Set<string>();
    for (const { id } of ENEMIES) {
      const v = enemyVisual(id);
      if (v.assetId && !seen.has(v.assetId)) {
        seen.add(v.assetId);
        jobs.push(this.registry.loadSheet('dusman', v.assetId));
      }
    }
    // Tüm temaların zemin/duvar/prop görselleri (yalnızca manifest'te olanlar istenir)
    for (const id of THEME_IDS) jobs.push(this.ensureThemeAssets(id));
    await Promise.all(jobs);
  }

  get stats(): SceneStats {
    return {
      frames: this.frames,
      running: this.running,
      units: this.enemies.size + (this.hero ? 1 : 0),
      effects: this.effects?.activeCount ?? 0,
      theme: this.theme.id,
      heroSheet: !!this.hero?.sheet,
    };
  }

  start(): void {
    if (this.running || this.destroyed) return;
    this.running = true;
    // Gizliyken olay gelmedi (catch-up olaysızdır): durumdan yeniden kur.
    this.resync();
    this.app.ticker.start();
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    this.app.ticker.stop();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stop();
    for (const d of this.disposers) d();
    this.disposers = [];
    this.app.ticker.remove(this.onFrame);
    this.app.destroy({ removeView: true }, { children: true });
  }

  // -------------------------------------------------------------------------
  // Oda

  private buildRoom(themeId: ThemeId): void {
    this.theme = THEMES[themeId];
    this.floorLayer.removeChildren().forEach((c) => c.destroy());
    for (const c of this.sorted.removeChildren()) if (!(c instanceof UnitView)) c.destroy();
    this.lightLayer.removeChildren().forEach((c) => c.destroy());
    this.lights = [];
    const t = this.theme;
    const room = buildRoom(themeSeed(themeId), t.props.length);

    for (const f of room.floor) {
      gridToScreen(f.gx, f.gy, tmp);
      const tex = this.registry.image('zemin', floorAssetId(t.id, f.variant));
      const obj = tex ? anchored(new Sprite(tex), 0.5, 0.5) : new Graphics(floorTile(t, f.variant));
      obj.position.set(tmp.x, tmp.y);
      this.floorLayer.addChild(obj);
    }
    for (const w of room.walls) {
      gridToScreen(w.gx, w.gy, tmp);
      const tex = this.registry.image('zemin', wallAssetId(t.id, w.variant));
      const obj = tex ? anchored(new Sprite(tex), 0.5, 0.75) : new Graphics(wallBlock(t, w.variant));
      obj.position.set(tmp.x, tmp.y - w.level * WALL_BLOCK_H);
      obj.zIndex = depthKey(tmp.y, LAYER.wall + w.level, tmp.x);
      // üst sıra hafif koyu (derinlik hissi)
      if (w.level === 1) obj.tint = 0xd8d0d8;
      this.sorted.addChild(obj);
    }
    for (const p of room.props) {
      const def = t.props[p.index]!;
      gridToScreen(p.gx, p.gy, tmp);
      const tex = this.registry.image('zemin', def.id);
      const obj = tex ? anchored(new Sprite(tex), 0.5, 0.75) : new Graphics(propContext(def.kind));
      obj.position.set(tmp.x, tmp.y);
      obj.zIndex = depthKey(tmp.y, LAYER.prop, tmp.x);
      this.sorted.addChild(obj);
      if (def.light !== undefined) {
        const glow = new Sprite(this.glow());
        glow.anchor.set(0.5);
        glow.tint = def.light;
        glow.position.set(tmp.x, tmp.y - 30);
        glow.scale.set(1.6, 1.2);
        glow.alpha = 0.5;
        this.lightLayer.addChild(glow);
        this.lights.push({ sprite: glow, base: 0.45, phase: Math.random() * 10 });
      }
    }
    // Birimleri geri ekle
    if (this.hero) this.sorted.addChild(this.hero);
    for (const e of this.enemies.values()) this.sorted.addChild(e);
    for (const m of this.motes) {
      m.g.tint = t.mote;
      m.g.blendMode = t.moteAdditive ? 'add' : 'normal';
    }
    this.vignette.alpha = t.vignette;
    this.host.dataset.theme = t.id;
  }

  private glow(): Texture {
    if (!this.glowTex) this.glowTex = makeGlowTexture();
    return this.glowTex;
  }

  private async ensureThemeAssets(themeId: ThemeId): Promise<void> {
    const t = THEMES[themeId];
    const ids = [0, 1, 2].flatMap((v) => [floorAssetId(themeId, v), wallAssetId(themeId, v)]).concat(t.props.map((p) => p.id));
    await this.registry.preloadImages('zemin', ids);
  }

  private setTheme(themeId: ThemeId): void {
    if (this.theme.id === themeId && this.floorLayer.children.length > 0) return;
    // Önce yer tutucu ile kur; varsa gerçek karolar yüklenince yeniden kur.
    this.buildRoom(themeId);
    const anyAsset = this.registry.manifest.size > 0;
    if (anyAsset) {
      void this.ensureThemeAssets(themeId).then(() => {
        if (!this.destroyed && this.theme.id === themeId) this.buildRoom(themeId);
      });
    }
  }

  private layout = (): void => {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const b = roomBounds();
    const bw = b.maxX - b.minX;
    const bh = b.maxY - b.minY + 40; // birimler/HP çubukları için pay
    // Oda tamamen sığsın, ama savaş alanı büyük görünsün diye ön köşeler biraz kırpılabilir (ZOOM).
    const scale = Math.max(0.5, Math.min(2.6, Math.min((w - 16) / bw, (h - 60) / bh) * CAMERA_ZOOM));
    gridToScreen(CAMERA_FOCUS.x, CAMERA_FOCUS.y, tmp);
    const fx = tmp.x;
    const fy = tmp.y - 30;
    this.world.scale.set(scale);
    this.world.position.set(Math.round(w / 2 - fx * scale), Math.round(h * 0.46 - fy * scale));
    this.vignette.width = w;
    this.vignette.height = h;
    for (const m of this.motes) {
      m.x = Math.random() * w;
      m.y = Math.random() * h;
    }
  };

  // -------------------------------------------------------------------------
  // Durumdan kurulum (başlangıç / görünür olunca)

  private resync(): void {
    const s = this.controller.state;
    const run = s.run;
    const dungeonId = run.dungeonId ?? s.lastDungeon?.id ?? 'cellar';
    this.setTheme(themeFor(getDungeon(dungeonId).theme));
    this.clearImpacts();
    this.effects?.clear();
    for (const e of this.enemies.values()) this.removeUnit(e);
    this.enemies.clear();

    const inRun = run.phase === 'fighting' || run.phase === 'resting';
    if (inRun || run.phase === 'recovering') {
      const hero = this.ensureHero();
      hero.revive();
      hero.place(HERO_SLOT.x, HERO_SLOT.y);
      hero.setFacing('SE');
      hero.setHp(s.hero.hp, derivedStats(s.hero).maxHp, true);
      if (run.phase === 'recovering') {
        hero.die();
      }
    } else if (this.hero) {
      this.removeUnit(this.hero);
      this.hero = null;
    }
    if (run.phase === 'fighting') this.spawnEnemies(s, false);
  }

  private ensureHero(): UnitView {
    if (!this.hero) {
      this.hero = new UnitView('hero', HERO_VISUAL, this.registry.sheet('kahraman', 'kahraman'), 'hero');
      this.sorted.addChild(this.hero);
    }
    return this.hero;
  }

  private removeUnit(u: UnitView): void {
    u.parent?.removeChild(u);
    u.destroy({ children: true });
  }

  private spawnEnemies(s: GameState, walkIn: boolean): void {
    for (const e of this.enemies.values()) this.removeUnit(e);
    this.enemies.clear();
    const list = s.run.enemies;
    for (let i = 0; i < list.length; i++) {
      const e = list[i]!;
      if (e.hp <= 0) continue;
      const v = enemyVisual(e.defId);
      const sheet = v.assetId ? this.registry.sheet('dusman', v.assetId) : null;
      const u = new UnitView(`e${e.uid}`, v, sheet, e.defId);
      const slot = enemySlot(i, e.boss);
      u.setFacing('SW');
      u.setHp(e.hp, e.maxHp, true);
      if (walkIn) {
        enemyEntry(slot, tmp);
        u.place(tmp.x, tmp.y);
        u.walkTo(slot.x, slot.y, ENEMY_WALK_MS + i * 120);
      } else {
        u.place(slot.x, slot.y);
      }
      this.enemies.set(u.fighterId, u);
      this.sorted.addChild(u);
    }
  }

  // -------------------------------------------------------------------------
  // Olaylar (sim tick'i içinde senkron gelir; yalnızca görsel durum değişir)

  private onEvent = (e: SequencedEvent): void => {
    if (this.destroyed) return;
    switch (e.type) {
      case 'runStart': {
        this.setTheme(themeFor(getDungeon(e.dungeonId).theme));
        for (const u of this.enemies.values()) u.vanish();
        const hero = this.ensureHero();
        hero.revive();
        hero.place(HERO_ENTRY.x, HERO_ENTRY.y);
        hero.setFacing('NE');
        hero.walkTo(HERO_SLOT.x, HERO_SLOT.y, HERO_WALK_MS);
        const s = this.controller.state;
        hero.setHp(s.hero.hp, derivedStats(s.hero).maxHp, true);
        break;
      }
      case 'waveStart': {
        const hero = this.ensureHero();
        hero.setFacing('SE');
        this.spawnEnemies(this.controller.state, true);
        if (this.controller.state.run.enemies.some((x) => x.boss)) {
          this.at(6.6, 3.2, tmp);
          this.effects.label(tmp.x, tmp.y - 90, 'BOSS!', 0xd070ff, 0.7, 1600);
        }
        break;
      }
      case 'hit': {
        const byHero = e.source === 'hero';
        const attacker = byHero ? this.hero : this.enemies.get(e.source);
        const target = e.target === 'hero' ? this.hero : this.enemies.get(e.target);
        let delay = 90;
        if (attacker && target) {
          delay = attacker.attack(target.gx, target.gy);
        }
        this.lastHitDelay = delay;
        this.queueImpact(delay, e.target, e.damage, e.crit, e.targetHp, byHero, false);
        break;
      }
      case 'kill': {
        const u = this.enemies.get(e.target);
        if (u) {
          this.lastKill.x = u.gx;
          this.lastKill.y = u.gy;
        }
        this.queueImpact(this.lastHitDelay + 15, e.target, e.gold, false, 0, true, true);
        break;
      }
      case 'loot': {
        this.at(this.lastKill.x, this.lastKill.y, tmp);
        this.effects.loot(tmp.x, tmp.y, RARITY_HEX[e.item.rarity] ?? 0xffffff, e.item.rarity);
        break;
      }
      case 'material': {
        this.at(this.lastKill.x, this.lastKill.y, tmp);
        this.effects.burst(tmp.x, tmp.y - 8, 0xe8dcc0, 5, 60);
        break;
      }
      case 'levelUp': {
        if (this.hero) {
          this.at(this.hero.gx, this.hero.gy, tmp);
          this.effects.levelUp(tmp.x, tmp.y, e.level);
        }
        break;
      }
      case 'secured': {
        if (this.hero && e.items > 0) {
          this.at(this.hero.gx, this.hero.gy, tmp);
          this.effects.label(tmp.x, tmp.y - this.hero.heightPx - 34, `${e.items} eşya güvende`, 0x8fe08f, 0.4, 1600);
        }
        break;
      }
      case 'dungeonCleared': {
        this.at(4.5, 4.5, tmp);
        this.effects.label(tmp.x, tmp.y - 110, `Zorluk ${e.difficulty} temizlendi!`, 0xffd66a, 0.7, 2200);
        this.effects.burst(tmp.x, tmp.y - 60, 0xffd66a, 20, 160);
        break;
      }
      case 'heroDeath': {
        this.hero?.die();
        for (const u of this.enemies.values()) u.setFacing('SW');
        break;
      }
      case 'heroRecovered':
        // Ceset kaldırılır; otomatik tekrar giriş varsa hemen ardından runStart yeni girişi oynatır.
        if (this.hero) {
          this.removeUnit(this.hero);
          this.hero = null;
        }
        break;
      case 'runEnd': {
        // Kahraman gitti: kalan düşmanlar solarak kaybolur
        for (const u of this.enemies.values()) u.vanish();
        if (e.reason === 'retreat') {
          if (this.hero && !this.hero.dying) {
            this.hero.setFacing('SW');
            this.hero.leaving = true;
            this.hero.walkTo(HERO_ENTRY.x, HERO_ENTRY.y, HERO_WALK_MS);
          }
        }
        break;
      }
      default:
        break;
    }
  };

  /** UI bildirimi (≤4/sn): HP çubuklarını otoriter durumla hizala (regen vb. olaysız değişimler). */
  private onNotify = (): void => {
    if (!this.running || this.destroyed) return;
    const s = this.controller.state;
    if (this.hero && !this.hero.dying) this.hero.setHp(s.hero.hp, derivedStats(s.hero).maxHp);
    if (s.run.phase === 'fighting') {
      for (const e of s.run.enemies) {
        const u = this.enemies.get(`e${e.uid}`);
        if (u && !u.dying && e.hp < u.hp) u.setHp(e.hp, e.maxHp);
      }
    }
  };

  private queueImpact(delay: number, targetId: string, damage: number, crit: boolean, hp: number, byHero: boolean, kill: boolean): void {
    let slot: Impact | undefined;
    for (const im of this.impacts) if (!im.active) { slot = im; break; }
    if (!slot) {
      if (this.impacts.length < IMPACT_QUEUE) {
        slot = { active: false, at: 0, targetId: '', damage: 0, crit: false, hp: 0, byHero: false, kill: false };
        this.impacts.push(slot);
      } else {
        // Kuyruk dolu: en erken olanı hemen uygula
        let first = this.impacts[0]!;
        for (const im of this.impacts) if (im.at < first.at) first = im;
        this.applyImpact(first);
        slot = first;
      }
    }
    slot.active = true;
    slot.at = this.now + delay;
    slot.targetId = targetId;
    slot.damage = damage;
    slot.crit = crit;
    slot.hp = hp;
    slot.byHero = byHero;
    slot.kill = kill;
    // Ticker duruyorsa (ör. ilk kare öncesi) bekletmeden uygula
    if (!this.running) this.applyImpact(slot);
  }

  private clearImpacts(): void {
    for (const im of this.impacts) im.active = false;
  }

  private applyImpact(im: Impact): void {
    im.active = false;
    const target = im.targetId === 'hero' ? this.hero : this.enemies.get(im.targetId);
    if (!target) return;
    this.at(target.gx, target.gy, tmp);
    const topY = tmp.y - target.heightPx - 14;
    if (im.kill) {
      target.die();
      this.effects.burst(tmp.x, tmp.y - target.heightPx / 2, 0xc4b8a8, 6, 60);
      this.effects.label(tmp.x + 18, topY - 22, `+${im.damage} altın`, 0xffd66a, 0.42, 1200);
      return;
    }
    target.setHp(im.hp, target.maxHp);
    target.hurt();
    this.effects.damage(tmp.x, topY, im.damage, im.crit, im.byHero ? 'dealt' : 'taken');
    if (im.byHero) this.effects.slash(tmp.x, tmp.y - target.heightPx * 0.55, false, im.crit ? 0xffc04a : 0xffffff);
    else this.effects.burst(tmp.x, tmp.y - target.heightPx * 0.5, 0xff5a4a, im.crit ? 6 : 3, 50);
  }

  private at(gx: number, gy: number, out: Point): Point {
    return gridToScreen(gx, gy, out);
  }

  // -------------------------------------------------------------------------
  // Kare döngüsü

  private onFrame = (): void => {
    const dt = Math.min(100, this.app.ticker.deltaMS);
    this.now += dt;
    this.frames++;

    for (const im of this.impacts) if (im.active && im.at <= this.now) this.applyImpact(im);

    if (this.hero) {
      this.hero.update(dt);
      if (this.hero.gone) {
        this.removeUnit(this.hero);
        this.hero = null;
      }
    }
    for (const u of this.enemies.values()) {
      u.update(dt);
      if (u.gone) {
        this.enemies.delete(u.fighterId);
        this.removeUnit(u);
      }
    }
    this.effects.update(dt);

    // ışık titremesi
    const t = this.now * 0.001;
    for (const l of this.lights) l.sprite.alpha = l.base + Math.sin(t * 7 + l.phase) * 0.05 + Math.sin(t * 13.3 + l.phase * 2) * 0.03;

    // ortam parçacıkları
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    const s = dt / 1000;
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(t + m.phase) * 4) * s;
      m.y += m.vy * s;
      if (m.y < -4) m.y = h + 4;
      if (m.y > h + 4) m.y = -4;
      if (m.x < -4) m.x = w + 4;
      if (m.x > w + 4) m.x = -4;
      m.g.position.set(m.x, m.y);
      m.g.alpha = 0.25 + 0.2 * Math.sin(t * 1.3 + m.phase);
    }
  };

  private makeMotes(): void {
    for (let i = 0; i < MOTES; i++) {
      const g = new Graphics().circle(0, 0, 1 + Math.random() * 1.2).fill(0xffffff);
      this.moteLayer.addChild(g);
      this.motes.push({ g, x: 0, y: 0, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 8, phase: Math.random() * 10 });
    }
  }
}

function themeSeed(id: ThemeId): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h;
}

function anchored<T extends Sprite>(s: T, ax: number, ay: number): T {
  s.anchor.set(ax, ay);
  return s;
}

function makeGlowTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return Texture.from(c);
}

function makeVignetteTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 118, 50, 128, 128, 180);
  grad.addColorStop(0, 'rgba(8,6,12,0)');
  grad.addColorStop(0.6, 'rgba(8,6,12,0.35)');
  grad.addColorStop(1, 'rgba(8,6,12,0.95)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return Texture.from(c);
}
