/**
 * Oyun döngüsü ve platform bağlantısı (core ile UI/render arasındaki tutkal).
 *
 * Kurallar (GDD 12):
 * - Görünürken: 100 ms sabit adımlı simülasyon (setInterval) + 60 sn autosave.
 * - Gizlenince: TÜM zamanlayıcılar durur, oyun kaydedilir, renderer'lar durdurulur.
 * - Tekrar görünür olunca: geçen süre tek seferde catchUp ile simüle edilir.
 * - Açılışta: kayıt yüklenir, offline süre (en fazla 8 sa) simüle edilir, özet üretilir.
 */
import {
  actions,
  catchUp,
  deserialize,
  EventBus,
  isSummaryEmpty,
  newGame,
  serialize,
  step,
  TICK_MS,
  type GameState,
  type ProgressSummary,
} from '../core';
import type { Clock } from '../platform/time';
import type { KeyValueStorage } from '../platform/storage';
import type { VisibilitySource } from '../platform/visibility';

export const SAVE_KEY = 'idler.save.v1';
export const AUTOSAVE_MS = 60_000;
/** UI bildirim aralığı (en fazla ~4/sn) */
export const UI_NOTIFY_MS = 250;
/** Bu süreden uzun aradan sonra özet gösterilir */
export const SUMMARY_MIN_MS = 60_000;
/** Ön planda tek tick'te bu kadardan fazla gecikme birikirse catch-up'a geçilir */
const MAX_FOREGROUND_LAG_MS = 5_000;

/** Renderer (PixiJS) kendi ticker'ını buradan başlatır/durdurur. */
export interface LoopHook {
  start(): void;
  stop(): void;
}

export interface Timers {
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
}

const defaultTimers: Timers = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (h) => globalThis.clearInterval(h as ReturnType<typeof setInterval>),
};

export interface ControllerDeps {
  clock: Clock;
  storage: KeyValueStorage;
  visibility: VisibilitySource;
  timers?: Timers;
  saveKey?: string;
  /** Yeni oyun seed'i (verilmezse saatten) */
  seed?: number;
}

type Action<A extends unknown[], R> = (state: GameState, ...args: A) => R;

export class GameController {
  state: GameState;
  readonly bus = new EventBus(50);
  /** Toplam sim tick sayısı (debug / test) */
  ticks = 0;
  running = false;
  /** Gösterilmeyi bekleyen son offline özeti */
  pendingSummary: ProgressSummary | null = null;
  loadError: string | null = null;

  private readonly clock: Clock;
  private readonly storage: KeyValueStorage;
  private readonly visibility: VisibilitySource;
  private readonly timers: Timers;
  private readonly saveKey: string;
  private tickHandle: unknown = null;
  private saveHandle: unknown = null;
  private lastWall = 0;
  private acc = 0;
  private lastNotify = 0;
  private readonly uiListeners = new Set<() => void>();
  private readonly hooks = new Set<LoopHook>();
  private unsubVisibility: (() => void) | null = null;

  constructor(deps: ControllerDeps) {
    this.clock = deps.clock;
    this.storage = deps.storage;
    this.visibility = deps.visibility;
    this.timers = deps.timers ?? defaultTimers;
    this.saveKey = deps.saveKey ?? SAVE_KEY;
    this.state = newGame(deps.seed ?? (this.clock.now() >>> 0), this.clock.now());
  }

  /** Kaydı yükler ve offline süreyi simüle eder. */
  boot(): ProgressSummary | null {
    const now = this.clock.now();
    const raw = this.storage.get(this.saveKey);
    if (raw) {
      try {
        const { state, savedAt } = deserialize(raw);
        this.state = state;
        const from = Math.max(savedAt, state.lastActiveAt || 0);
        this.applyCatchUp(now - from);
      } catch (e) {
        this.loadError = e instanceof Error ? e.message : String(e);
        // Bozuk kaydı ezmemek için yedekle
        this.storage.set(`${this.saveKey}.corrupt`, raw);
      }
    }
    this.state.lastActiveAt = now;
    return this.pendingSummary;
  }

  /** Görünürlüğe bağlanır; görünürse döngüyü başlatır. */
  start(): void {
    this.unsubVisibility = this.visibility.subscribe((v) => (v ? this.resume() : this.pause()));
    if (this.visibility.isVisible()) this.resume();
  }

  /** Her şeyi durdurur (test/temizlik). */
  dispose(): void {
    this.pause();
    this.unsubVisibility?.();
    this.unsubVisibility = null;
  }

  private resume(): void {
    if (this.running) return;
    const now = this.clock.now();
    this.applyCatchUp(now - this.state.lastActiveAt);
    this.state.lastActiveAt = now;
    this.lastWall = now;
    this.acc = 0;
    this.running = true;
    this.tickHandle = this.timers.setInterval(() => this.tick(), TICK_MS);
    this.saveHandle = this.timers.setInterval(() => this.save(), AUTOSAVE_MS);
    for (const h of this.hooks) h.start();
    this.notify(true);
  }

  private pause(): void {
    if (!this.running) return;
    this.running = false;
    if (this.tickHandle !== null) this.timers.clearInterval(this.tickHandle);
    if (this.saveHandle !== null) this.timers.clearInterval(this.saveHandle);
    this.tickHandle = this.saveHandle = null;
    for (const h of this.hooks) h.stop();
    this.save();
  }

  private applyCatchUp(elapsed: number): void {
    if (!(elapsed > 0)) return;
    const summary = catchUp(this.state, elapsed);
    if (elapsed >= SUMMARY_MIN_MS && !isSummaryEmpty(summary)) this.pendingSummary = summary;
  }

  /** Ön plan tick'i: duvar saatine göre sabit 100 ms adımlar. */
  tick(): void {
    const now = this.clock.now();
    let dt = now - this.lastWall;
    this.lastWall = now;
    if (dt < 0) dt = 0;
    if (dt > MAX_FOREGROUND_LAG_MS) {
      // Uyku / takılma: büyük boşluğu catch-up ile kapat
      this.applyCatchUp(dt);
    } else {
      this.acc += dt;
      while (this.acc >= TICK_MS) {
        step(this.state, TICK_MS, this.bus);
        this.acc -= TICK_MS;
        this.ticks++;
      }
    }
    this.state.lastActiveAt = now;
    this.notify(false);
  }

  save(): boolean {
    const now = this.clock.now();
    if (this.running) this.state.lastActiveAt = now;
    return this.storage.set(this.saveKey, serialize(this.state, this.state.lastActiveAt));
  }

  /** Oyuncu eylemi çalıştırır ve UI'ı hemen bilgilendirir. */
  dispatch<A extends unknown[], R>(fn: Action<A, R>, ...args: A): R {
    const r = fn(this.state, ...args);
    this.notify(true);
    return r;
  }

  get actions() {
    const b = this.bus;
    return {
      enterDungeon: (id: string, difficulty?: number) => this.dispatch(actions.enterDungeon, id, difficulty ?? 1, b),
      retreat: () => this.dispatch(actions.retreat, b),
      equip: (uid: number) => this.dispatch(actions.equip, uid),
      unequip: (slot: Parameters<typeof actions.unequip>[1]) => this.dispatch(actions.unequip, slot),
      sell: (uid: number) => this.dispatch(actions.sell, uid),
      sellAllUpTo: (rarity: number) => this.dispatch(actions.sellAllUpTo, rarity),
      allocateStat: (stat: Parameters<typeof actions.allocateStat>[1], n?: number) =>
        this.dispatch(actions.allocateStat, stat, n ?? 1),
      toggleAutoReenter: (v?: boolean) => this.dispatch(actions.toggleAutoReenter, v),
    };
  }

  dismissSummary(): void {
    this.pendingSummary = null;
    this.notify(true);
  }

  resetGame(seed?: number): void {
    this.storage.remove(this.saveKey);
    this.state = newGame(seed ?? (this.clock.now() >>> 0), this.clock.now());
    this.bus.clear();
    this.pendingSummary = null;
    this.save();
    this.notify(true);
  }

  /** UI aboneliği; en fazla UI_NOTIFY_MS'de bir (eylemlerde hemen) çağrılır. */
  subscribe(fn: () => void): () => void {
    this.uiListeners.add(fn);
    return () => this.uiListeners.delete(fn);
  }

  /** Renderer döngüsü kaydı; görünürlükle birlikte başlatılır/durdurulur. */
  addLoopHook(hook: LoopHook): () => void {
    this.hooks.add(hook);
    if (this.running) hook.start();
    return () => {
      this.hooks.delete(hook);
      hook.stop();
    };
  }

  private notify(force: boolean): void {
    const now = this.clock.now();
    if (!force && now - this.lastNotify < UI_NOTIFY_MS) return;
    this.lastNotify = now;
    for (const l of this.uiListeners) l();
  }
}
