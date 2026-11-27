import { describe, expect, it } from 'vitest';
import { GameController, SAVE_KEY, type Timers } from '../src/app/GameController';
import { createManualClock, createManualVisibility, createMemoryStorage } from '../src/platform';
import { actions, deserialize, newGame, serialize } from '../src/core';

function fakeTimers() {
  const active = new Map<number, { fn: () => void; ms: number }>();
  let id = 0;
  const timers: Timers = {
    setInterval: (fn, ms) => {
      active.set(++id, { fn, ms });
      return id;
    },
    clearInterval: (h) => {
      active.delete(h as number);
    },
  };
  /** ms'lik tüm interval'ları çalıştırır */
  const fire = (ms: number) => {
    for (const t of [...active.values()]) if (t.ms === ms) t.fn();
  };
  return { timers, active, fire };
}

function setup(initialVisible = true, storage = createMemoryStorage()) {
  const clock = createManualClock(1_000_000);
  const vis = createManualVisibility(initialVisible);
  const ft = fakeTimers();
  const c = new GameController({ clock, storage, visibility: vis, timers: ft.timers, seed: 1 });
  return { c, clock, vis, ft, storage };
}

describe('GameController (oyun döngüsü)', () => {
  it('görünürken 100 ms tick + 60 sn autosave çalışır', () => {
    const { c, clock, ft } = setup();
    c.boot();
    c.start();
    expect(c.running).toBe(true);
    expect([...ft.active.values()].map((t) => t.ms).sort()).toEqual([100, 60_000]);
    c.actions.enterDungeon('cellar');
    for (let i = 0; i < 50; i++) {
      clock.advance(100);
      ft.fire(100);
    }
    expect(c.ticks).toBe(50);
    expect(c.state.simTime).toBe(5_000);
  });

  it('gizlenince TÜM zamanlayıcılar durur ve kaydedilir; görünür olunca catch-up', () => {
    const { c, clock, vis, ft, storage } = setup();
    c.boot();
    c.start();
    c.actions.enterDungeon('cellar');
    let started = 0, stopped = 0;
    c.addLoopHook({ start: () => started++, stop: () => stopped++ });
    expect(started).toBe(1);
    vis.set(false);
    expect(c.running).toBe(false);
    expect(ft.active.size).toBe(0);
    expect(stopped).toBe(1);
    expect(storage.get(SAVE_KEY)).not.toBeNull();
    const ticks = c.ticks;
    const sim = c.state.simTime;
    clock.advance(10 * 60_000);
    ft.fire(100); // hiçbir şey çalışmamalı
    expect(c.ticks).toBe(ticks);
    vis.set(true);
    expect(c.running).toBe(true);
    expect(started).toBe(2);
    expect(c.state.simTime - sim).toBe(10 * 60_000);
    expect(c.pendingSummary).not.toBeNull();
    expect(c.pendingSummary!.wavesCleared).toBeGreaterThan(0);
  });

  it('açılışta offline süre simüle edilir (8 sa limit) ve özet üretilir', () => {
    const storage = createMemoryStorage();
    const s = newGame(3, 0);
    actions.enterDungeon(s, 'cellar');
    s.lastActiveAt = 1_000_000 - 20 * 3_600_000; // 20 saat önce
    storage.set(SAVE_KEY, serialize(s, s.lastActiveAt));
    const { c } = setup(true, storage);
    const summary = c.boot();
    expect(summary).not.toBeNull();
    expect(summary!.capped).toBe(true);
    expect(summary!.simulatedMs).toBe(8 * 3_600_000);
    expect(c.state.simTime).toBe(8 * 3_600_000);
    expect(c.state.lastActiveAt).toBe(1_000_000);
  });

  it('bozuk kayıt yedeklenir, yeni oyun başlar', () => {
    const storage = createMemoryStorage({ [SAVE_KEY]: '{bozuk' });
    const { c } = setup(true, storage);
    c.boot();
    expect(c.loadError).not.toBeNull();
    expect(storage.get(`${SAVE_KEY}.corrupt`)).toBe('{bozuk');
    expect(c.state.hero.level).toBe(1);
  });

  it('gizli başlarsa döngü başlamaz', () => {
    const { c, ft } = setup(false);
    c.boot();
    c.start();
    expect(c.running).toBe(false);
    expect(ft.active.size).toBe(0);
  });

  it('UI bildirimi en fazla 250 ms de bir (eylemlerde hemen)', () => {
    const { c, clock, ft } = setup();
    c.boot();
    c.start();
    let n = 0;
    c.subscribe(() => n++);
    for (let i = 0; i < 10; i++) {
      clock.advance(100);
      ft.fire(100);
    }
    expect(n).toBeLessThanOrEqual(4);
    expect(n).toBeGreaterThanOrEqual(3);
    const before = n;
    c.actions.allocateStat('str'); // puan yok ama UI yine bilgilendirilir
    expect(n).toBe(before + 1);
  });

  it('kayıt sonrası yüklenen durum aynı', () => {
    const { c, storage } = setup();
    c.boot();
    c.start();
    c.actions.enterDungeon('cellar');
    c.save();
    const loaded = deserialize(storage.get(SAVE_KEY)!).state;
    expect(loaded).toEqual(c.state);
  });
});
