import { describe, expect, it } from 'vitest';
import { actions, BASE_OFFLINE_CAP_MS, catchUp, EventBus, newGame, step, type GameState } from '../src/core';

const HOUR = 3_600_000;

/** Basit "oyuncu": puanları dağıtır, daha iyi eşyayı takar, kalanı satar. */
function autoplay(s: GameState): void {
  while (s.hero.statPoints > 0) actions.allocateStat(s, s.hero.statPoints % 2 ? 'str' : 'vit');
  for (const it of s.inventory.slice()) {
    const cur = s.hero.equipment[it.slot];
    if (!cur || it.rarity * 10 + it.ilvl > cur.rarity * 10 + cur.ilvl) actions.equip(s, it.uid);
  }
  actions.sellAllUpTo(s, 4);
}

describe('sim', () => {
  it('aynı seed + aynı adımlar = birebir aynı durum (deterministik)', () => {
    const a = newGame(77);
    const b = newGame(77);
    actions.enterDungeon(a, 'cellar');
    actions.enterDungeon(b, 'cellar');
    for (let i = 0; i < 20_000; i++) {
      step(a, 100);
      step(b, 100);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('olay yayıcı (EventBus) sonucu değiştirmez', () => {
    const a = newGame(5);
    const b = newGame(5);
    actions.enterDungeon(a, 'cellar');
    actions.enterDungeon(b, 'cellar');
    const bus = new EventBus(50);
    for (let i = 0; i < 5_000; i++) {
      step(a, 100, bus);
      step(b, 100);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(bus.recent().length).toBe(50);
  });

  it('catchUp (1 sn adım) ~ ön plan (100 ms adım) — 1 saatte benzer ilerleme', () => {
    let fgWaves = 0, cuWaves = 0, fgGold = 0, cuGold = 0, fgXp = 0, cuXp = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const a = newGame(seed);
      const b = newGame(seed);
      actions.enterDungeon(a, 'cellar');
      actions.enterDungeon(b, 'cellar');
      for (let i = 0; i < HOUR / 100; i++) step(a, 100);
      catchUp(b, HOUR);
      fgWaves += a.stats.wavesCleared; cuWaves += b.stats.wavesCleared;
      fgGold += a.stats.goldEarned; cuGold += b.stats.goldEarned;
      fgXp += a.stats.xpEarned; cuXp += b.stats.xpEarned;
    }
    expect(cuWaves / fgWaves).toBeGreaterThan(0.8);
    expect(cuWaves / fgWaves).toBeLessThan(1.25);
    expect(cuGold / fgGold).toBeGreaterThan(0.75);
    expect(cuGold / fgGold).toBeLessThan(1.33);
    expect(cuXp / fgXp).toBeGreaterThan(0.75);
    expect(cuXp / fgXp).toBeLessThan(1.33);
  });

  it('catchUp özeti istatistik farkıyla tutarlı', () => {
    const s = newGame(3);
    actions.enterDungeon(s, 'cellar');
    const g0 = s.stats.goldEarned;
    const sum = catchUp(s, HOUR / 2);
    expect(sum.simulatedMs).toBe(HOUR / 2);
    expect(sum.capped).toBe(false);
    expect(sum.gold).toBe(s.stats.goldEarned - g0);
    expect(sum.wavesCleared).toBe(s.stats.wavesCleared);
    expect(sum.kills).toBeGreaterThan(0);
    expect(sum.xp).toBeGreaterThan(0);
    expect(s.simTime).toBe(HOUR / 2);
  });

  it('catchUp 8 saat ile sınırlı', () => {
    const s = newGame(3);
    const sum = catchUp(s, 10 * HOUR);
    expect(sum.elapsedMs).toBe(10 * HOUR);
    expect(sum.simulatedMs).toBe(BASE_OFFLINE_CAP_MS);
    expect(sum.capped).toBe(true);
    expect(s.simTime).toBe(8 * HOUR);
  });

  it('performans: 8 saatlik catch-up < 1.5 sn', () => {
    const s = newGame(9);
    actions.enterDungeon(s, 'cellar');
    const t0 = performance.now();
    const sum = catchUp(s, 8 * HOUR);
    const ms = performance.now() - t0;
    expect(sum.wavesCleared).toBeGreaterThan(100);
    expect(ms).toBeLessThan(1500);
  });

  it('denge: seviye 1 den başlayan oyuncu Mahzen de ilerler ve Goblin Mağarası nı açar', () => {
    const s = newGame(42);
    actions.enterDungeon(s, 'cellar');
    for (let i = 0; i < 12; i++) {
      catchUp(s, 5 * 60_000);
      autoplay(s);
    }
    // 1 saat
    expect(s.hero.level).toBeGreaterThanOrEqual(5);
    expect(s.dungeons.cellar!.bestCleared).toBeGreaterThanOrEqual(3);
    expect(s.dungeons.goblinCave!.unlocked).toBe(true);
  });
});
