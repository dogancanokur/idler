import { describe, expect, it } from 'vitest';
import {
  createRng,
  derivedStats,
  enemyScale,
  newGame,
  regenHp,
  rollDamage,
  selectEnemyTarget,
  selectPartyTarget,
  step,
  type Enemy,
  type Fighter,
} from '../src/core';
import { setEnemies, startFight } from './helpers';

function runUntil(state: ReturnType<typeof newGame>, pred: () => boolean, maxMs = 600_000, dt = 100): number {
  let t = 0;
  while (!pred() && t < maxMs) {
    step(state, dt);
    t += dt;
  }
  return t;
}

describe('hasar formülü', () => {
  it('max(1, atk*0.9..1.1 - zırh*0.5), kritikte *critMult', () => {
    const r = createRng(1);
    for (let i = 0; i < 5000; i++) {
      const { damage, crit } = rollDamage(r, { attack: 100, critChance: 0.3, critMult: 2 }, 20);
      const lo = crit ? (90 - 10) * 2 : 90 - 10;
      const hi = crit ? (110 - 10) * 2 : 110 - 10;
      expect(damage).toBeGreaterThanOrEqual(lo - 1);
      expect(damage).toBeLessThanOrEqual(hi + 1);
    }
    expect(rollDamage(r, { attack: 1, critChance: 0, critMult: 1.5 }, 1000).damage).toBe(1);
  });

  it('kritik oranı yaklaşık critChance', () => {
    const r = createRng(9);
    let crits = 0;
    for (let i = 0; i < 20_000; i++) if (rollDamage(r, { attack: 10, critChance: 0.2, critMult: 1.5 }, 0).crit) crits++;
    expect(crits / 20_000).toBeCloseTo(0.2, 1);
  });
});

describe('hedef seçimi', () => {
  it('parti en düşük HP li canlı düşmana, düşmanlar öndeki canlı üyeye saldırır', () => {
    const e = (uid: number, hp: number) => ({ uid, hp } as Enemy);
    expect(selectEnemyTarget([e(1, 30), e(2, 10), e(3, 0), e(4, 20)])!.uid).toBe(2);
    expect(selectEnemyTarget([e(1, 0)])).toBeNull();
    const f = (id: string, hp: number) => ({ id, hp } as Fighter);
    expect(selectPartyTarget([f('a', 0), f('b', 5), f('c', 50)])!.id).toBe('b');
    expect(selectPartyTarget([f('a', 0)])).toBeNull();
  });
});

describe('savaş sonuçları', () => {
  it('seviye 1 kahraman fare dalgasını yener', () => {
    const s = newGame(11);
    startFight(s);
    setEnemies(s, ['rat', 'rat']);
    runUntil(s, () => s.run.phase !== 'fighting', 60_000);
    expect(s.run.phase).toBe('resting');
    expect(s.run.wave).toBe(2);
    expect(s.hero.hp).toBeGreaterThan(0);
    expect(s.stats.kills).toBe(2);
    expect(s.gold).toBeGreaterThan(0);
  });

  it('seviye 1 kahraman zorluk 1 de ilk 3 dalgayı geçer', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = newGame(seed);
      startFight(s);
      runUntil(s, () => s.stats.wavesCleared >= 3 || s.stats.deaths > 0, 300_000);
      expect(s.stats.deaths).toBe(0);
      expect(s.stats.wavesCleared).toBeGreaterThanOrEqual(3);
    }
  });

  it('seviye 1 kahraman zorluk 30 boss una yenilir', () => {
    const s = newGame(12);
    startFight(s, 'cellar', 30, 10);
    expect(s.run.enemies[0]!.boss).toBe(true);
    runUntil(s, () => s.run.phase !== 'fighting', 120_000);
    expect(s.run.phase).toBe('recovering');
    expect(s.stats.deaths).toBe(1);
  });

  it('düşman ölçeklemesi 1.15^(d-1)', () => {
    expect(enemyScale(1)).toBe(1);
    expect(enemyScale(2)).toBeCloseTo(1.15);
    expect(enemyScale(11)).toBeCloseTo(Math.pow(1.15, 10));
    const s = newGame(1);
    startFight(s, 'cellar', 10, 10);
    expect(s.run.enemies[0]!.maxHp).toBe(Math.round(220 * Math.pow(1.15, 9)));
    expect(s.run.enemies[0]!.attack).toBeCloseTo(9 * Math.pow(1.15, 9));
  });

  it('savaş dışında %2/sn iyileşme', () => {
    expect(regenHp(50, 100, 1000)).toBeCloseTo(52);
    expect(regenHp(99.5, 100, 1000)).toBe(100);
    const s = newGame(1);
    s.hero.hp = 10;
    step(s, 10_000); // köyde (idle)
    expect(s.hero.hp).toBeCloseTo(10 + 90 * 0.02 * 10);
  });

  it('savaş sırasında iyileşme yok', () => {
    const s = newGame(1);
    startFight(s);
    setEnemies(s, ['rat']);
    s.run.enemies[0]!.attack = 0.0001; // en az 1 hasar
    s.hero.hp = 50;
    s.run.heroTimer = 1e9; // kahraman saldırmasın
    step(s, 1000);
    expect(s.hero.hp).toBeLessThan(50);
  });

  it('dinlenme: HP eşiğin altındaysa yeni dalga beklenir', () => {
    const s = newGame(1);
    startFight(s);
    setEnemies(s, ['rat']);
    s.run.enemies[0]!.hp = 1;
    s.run.heroTimer = 0;
    step(s, 100);
    expect(s.run.phase).toBe('resting');
    s.hero.hp = 10;
    step(s, 2000);
    expect(s.run.phase).toBe('resting');
    runUntil(s, () => s.run.phase === 'fighting', 60_000);
    expect(s.hero.hp).toBeGreaterThanOrEqual(derivedStats(s.hero).maxHp * 0.7);
  });
});
