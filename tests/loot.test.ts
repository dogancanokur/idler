import { describe, expect, it } from 'vitest';
import {
  AFFIX_COUNT,
  createRng,
  generateItem,
  ITEM_BASES,
  rarityWeights,
  rollRarity,
  sellValue,
  SLOTS,
} from '../src/core';

function distribution(difficulty: number, n = 100_000): number[] {
  const r = createRng(2024);
  const c = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) c[rollRarity(r, difficulty)]!++;
  return c.map((x) => x / n);
}

describe('loot', () => {
  it('her slot için en az 3 taban tip', () => {
    for (const slot of SLOTS) expect(ITEM_BASES.filter((b) => b.slot === slot).length).toBeGreaterThanOrEqual(3);
  });

  it('zorluk 1 ağırlıkları GDD ile aynı (60/25/10/4/1)', () => {
    expect(rarityWeights(1)).toEqual([60, 25, 10, 4, 1]);
    const d = distribution(1);
    expect(d[0]).toBeCloseTo(0.6, 1);
    expect(d[1]).toBeCloseTo(0.25, 1);
    expect(d[2]).toBeCloseTo(0.1, 1);
    expect(d[3]).toBeGreaterThan(0.03);
    expect(d[3]).toBeLessThan(0.05);
    expect(d[4]).toBeGreaterThan(0.005);
    expect(d[4]).toBeLessThan(0.015);
  });

  it('zorluk arttıkça üst nadirlik payı artar', () => {
    const d1 = distribution(1);
    const d10 = distribution(10);
    const d30 = distribution(30);
    expect(d10[0]).toBeLessThan(d1[0]!);
    expect(d30[0]).toBeLessThan(d10[0]!);
    for (const i of [2, 3, 4]) {
      expect(d10[i]).toBeGreaterThan(d1[i]!);
      expect(d30[i]).toBeGreaterThan(d10[i]!);
    }
  });

  it('eşya yapısı: affix sayısı nadirliğe eşit, tekrar etmez, değerler pozitif', () => {
    const r = createRng(1);
    const uids = { nextUid: 1 };
    for (let i = 0; i < 2000; i++) {
      const it = generateItem(r, uids, 1 + (i % 30), 5);
      expect(it.affixes.length).toBe(AFFIX_COUNT[it.rarity]);
      expect(new Set(it.affixes.map((a) => a.stat)).size).toBe(it.affixes.length);
      for (const a of it.affixes) expect(a.value).toBeGreaterThan(0);
      expect(it.attack + it.armor + it.hp).toBeGreaterThan(0);
      const base = ITEM_BASES.find((b) => b.id === it.baseId)!;
      expect(base.slot).toBe(it.slot);
      expect(base.minIlvl).toBeLessThanOrEqual(it.ilvl);
    }
    expect(uids.nextUid).toBe(2001);
  });

  it('satış değeri seviye ve nadirlikle artar', () => {
    const r = createRng(1);
    const u = { nextUid: 1 };
    const a = generateItem(r, u, 1, 1, 0);
    const b = generateItem(r, u, 10, 1, 0);
    const c = generateItem(r, u, 10, 1, 4);
    expect(sellValue(b)).toBeGreaterThan(sellValue(a));
    expect(sellValue(c)).toBe(sellValue(b) * 16);
  });

  it('eşya üretimi deterministik', () => {
    const a = generateItem(createRng(42), { nextUid: 1 }, 7, 3);
    const b = generateItem(createRng(42), { nextUid: 1 }, 7, 3);
    expect(a).toEqual(b);
  });
});
