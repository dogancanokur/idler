import { describe, expect, it } from 'vitest';
import {
  actions,
  DUNGEONS,
  ENEMY_BY_ID,
  generateItem,
  INVENTORY_CAP,
  isBossWave,
  newGame,
  recoveryTimeMs,
  rollWaveDefs,
  step,
  updateUnlocks,
} from '../src/core';
import { setEnemies, startFight } from './helpers';

describe('dungeon verisi', () => {
  it('5 dungeon, her biri 9 normal + 1 boss dalga, tanımlar tutarlı', () => {
    expect(DUNGEONS.length).toBe(5);
    for (const d of DUNGEONS) {
      expect(d.normalWaves).toBe(9);
      expect(isBossWave(d, 10)).toBe(true);
      expect(ENEMY_BY_ID[d.boss]?.boss).toBe(true);
      for (const e of d.enemies) expect(ENEMY_BY_ID[e]).toBeDefined();
    }
  });

  it('dalga 1-4 düşman, 10. dalga boss', () => {
    const s = newGame(5);
    const d = DUNGEONS[0]!;
    for (let i = 0; i < 200; i++) {
      for (let w = 1; w <= 9; w++) {
        const defs = rollWaveDefs(s, d, w);
        expect(defs.length).toBeGreaterThanOrEqual(1);
        expect(defs.length).toBeLessThanOrEqual(4);
        expect(defs.every((e) => !e.boss && e.minWave <= w)).toBe(true);
      }
      expect(rollWaveDefs(s, d, 10).map((e) => e.id)).toEqual(['cryptWarden']);
    }
  });

  it('kilit kuralları', () => {
    const s = newGame(1);
    expect(s.dungeons.cellar!.unlocked).toBe(true);
    expect(s.dungeons.goblinCave!.unlocked).toBe(false);
    expect(actions.enterDungeon(s, 'goblinCave').ok).toBe(false);
    s.dungeons.cellar!.bestCleared = 2;
    updateUnlocks(s);
    expect(s.dungeons.goblinCave!.unlocked).toBe(false);
    s.dungeons.cellar!.bestCleared = 3;
    updateUnlocks(s);
    expect(s.dungeons.goblinCave!.unlocked).toBe(true);
    expect(s.dungeons.cursedGraveyard!.unlocked).toBe(false);
    expect(actions.enterDungeon(s, 'goblinCave').ok).toBe(true);
  });

  it('zorluk seçimi en fazla bestCleared+1', () => {
    const s = newGame(1);
    expect(actions.enterDungeon(s, 'cellar', 2).ok).toBe(false);
    s.dungeons.cellar!.bestCleared = 4;
    expect(actions.enterDungeon(s, 'cellar', 5).ok).toBe(true);
    expect(s.run.difficulty).toBe(5);
    expect(actions.enterDungeon(s, 'cellar', 6).ok).toBe(false);
  });

  it('boss yenilince temizlenir, zorluk +1, loot güvenceye alınır', () => {
    const s = newGame(1);
    startFight(s, 'cellar', 1, 10);
    s.run.carried.items.push(generateItem(s.rng, s, 1, 1));
    s.run.carried.materials.bone = 2;
    s.run.enemies[0]!.hp = 1;
    s.run.heroTimer = 0;
    step(s, 100);
    expect(s.dungeons.cellar!.bestCleared).toBe(1);
    expect(s.dungeons.cellar!.clears).toBe(1);
    expect(s.run.difficulty).toBe(2);
    expect(s.run.wave).toBe(1);
    expect(s.run.carried.items.length).toBe(0);
    expect(s.inventory.length).toBeGreaterThanOrEqual(2); // taşınan + boss drop
    expect(s.materials.bone).toBeGreaterThanOrEqual(5); // 2 + boss 3..5
  });
});

describe('ölüm kuralları ve güvenli aktarma', () => {
  it('her 3 dalgada bir loot köye aktarılır', () => {
    const s = newGame(1);
    startFight(s, 'cellar', 1, 2);
    const it = generateItem(s.rng, s, 1, 1);
    s.run.carried.items.push(it);
    setEnemies(s, ['rat']);
    s.run.enemies[0]!.hp = 1;
    s.run.heroTimer = 0;
    step(s, 100); // dalga 2 temizlendi: aktarma yok
    expect(s.run.wave).toBe(3);
    expect(s.run.carried.items).toContain(it);
    setEnemies(s, ['rat']);
    s.run.enemies[0]!.hp = 1;
    s.run.heroTimer = 0;
    step(s, 100); // dalga 3 temizlendi: aktarma
    expect(s.run.wave).toBe(4);
    expect(s.inventory.map((i) => i.uid)).toContain(it.uid);
    expect(s.run.carried.items.length).toBe(0);
  });

  it('ölünce taşınan loot kaybolur, güvendeki kalır, altın/XP korunur', () => {
    const s = newGame(1);
    s.hero.level = 3;
    const safe = generateItem(s.rng, s, 1, 1);
    s.inventory.push(safe);
    s.materials.bone = 4;
    startFight(s, 'cellar', 30, 10);
    s.run.carried.items.push(generateItem(s.rng, s, 1, 1), generateItem(s.rng, s, 1, 1));
    s.run.carried.materials.bone = 7;
    s.gold = 123;
    s.hero.xp = 40;
    let t = 0;
    while (s.run.phase === 'fighting' && t < 120_000) {
      step(s, 100);
      t += 100;
    }
    expect(s.run.phase).toBe('recovering');
    expect(s.inventory.map((i) => i.uid)).toEqual([safe.uid]);
    expect(s.materials.bone).toBe(4);
    expect(s.run.carried.items.length).toBe(0);
    expect(s.stats.itemsLost).toBe(2);
    expect(s.gold).toBeGreaterThanOrEqual(123);
    expect(s.hero.xp).toBeGreaterThanOrEqual(40);
    expect(s.run.phaseTimer).toBe(recoveryTimeMs(3));
    expect(recoveryTimeMs(3)).toBe(45_000);
  });

  it('iyileşme süresi bitince otomatik tekrar giriş (açıksa)', () => {
    const s = newGame(1);
    actions.enterDungeon(s, 'cellar', 1);
    startFight(s, 'cellar', 30, 10);
    s.lastDungeon = { id: 'cellar', difficulty: 1 };
    while (s.run.phase === 'fighting') step(s, 100);
    expect(s.run.phase).toBe('recovering');
    expect(actions.enterDungeon(s, 'cellar', 1).ok).toBe(false); // iyileşirken giremez
    const ms = recoveryTimeMs(s.hero.level);
    step(s, ms - 1000);
    expect(s.run.phase).toBe('recovering');
    step(s, 1000);
    expect(s.run.phase).toBe('resting');
    expect(s.run.dungeonId).toBe('cellar');
    expect(s.run.difficulty).toBe(1);
    expect(s.hero.hp).toBeGreaterThan(0);
  });

  it('otomatik tekrar giriş kapalıysa köyde bekler', () => {
    const s = newGame(1);
    actions.toggleAutoReenter(s, false);
    startFight(s, 'cellar', 30, 10);
    while (s.run.phase === 'fighting') step(s, 100);
    step(s, recoveryTimeMs(1));
    expect(s.run.phase).toBe('idle');
    expect(s.hero.hp).toBe(90);
  });

  it('geri çekilmek taşınan loot u güvenceye alır', () => {
    const s = newGame(1);
    startFight(s);
    s.run.carried.items.push(generateItem(s.rng, s, 1, 1));
    expect(actions.retreat(s).ok).toBe(true);
    expect(s.run.phase).toBe('idle');
    expect(s.inventory.length).toBe(1);
    expect(actions.retreat(s).ok).toBe(false);
  });

  it('envanter doluysa aktarılan fazla eşya otomatik satılır', () => {
    const s = newGame(1);
    for (let i = 0; i < INVENTORY_CAP; i++) s.inventory.push(generateItem(s.rng, s, 1, 1));
    startFight(s);
    s.run.carried.items.push(generateItem(s.rng, s, 1, 1));
    const g = s.gold;
    actions.retreat(s);
    expect(s.inventory.length).toBe(INVENTORY_CAP);
    expect(s.gold).toBeGreaterThan(g);
    expect(s.stats.itemsAutoSold).toBe(1);
  });
});
