import { describe, expect, it } from 'vitest';
import { actions, computeDerived, derivedStats, gainXp, newGame, xpToNext, type Item } from '../src/core';

function item(p: Partial<Item>): Item {
  return { uid: 9999, baseId: 'copperRing', slot: 'ring', rarity: 0, ilvl: 1, attack: 0, armor: 0, hp: 0, affixes: [], upgrade: 0, ...p };
}

describe('XP eğrisi', () => {
  it('xpToNext = floor(50 * level^1.6)', () => {
    expect(xpToNext(1)).toBe(50);
    expect(xpToNext(2)).toBe(Math.floor(50 * Math.pow(2, 1.6)));
    expect(xpToNext(10)).toBe(1990);
    for (let l = 1; l < 100; l++) expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
  });

  it('seviye atlama 3 stat puanı verir, birden çok seviye atlanabilir', () => {
    const s = newGame(1);
    expect(gainXp(s.hero, 49)).toBe(0);
    expect(gainXp(s.hero, 1)).toBe(1);
    expect(s.hero.level).toBe(2);
    expect(s.hero.xp).toBe(0);
    expect(s.hero.statPoints).toBe(3);
    const lv = gainXp(s.hero, xpToNext(2) + xpToNext(3) + 5);
    expect(lv).toBe(2);
    expect(s.hero.level).toBe(4);
    expect(s.hero.xp).toBe(5);
    expect(s.hero.statPoints).toBe(9);
  });
});

describe('stat türetme', () => {
  it('başlangıç kahramanı', () => {
    const s = newGame(1);
    const d = derivedStats(s.hero);
    expect(d.maxHp).toBe(90); // 40 + 10*5
    expect(d.attack).toBe(14); // 2*5 + kısa kılıç 4
    expect(d.attackSpeed).toBeCloseTo(1.05);
    expect(d.critChance).toBeCloseTo(0.075);
    expect(d.critMult).toBe(1.5);
    expect(d.armor).toBe(0);
    expect(s.hero.hp).toBe(90);
  });

  it('stat dağıtma etkileri', () => {
    const s = newGame(1);
    s.hero.statPoints = 4;
    expect(actions.allocateStat(s, 'str').ok).toBe(true);
    expect(actions.allocateStat(s, 'vit').ok).toBe(true);
    expect(actions.allocateStat(s, 'agi', 2).ok).toBe(true);
    expect(actions.allocateStat(s, 'int').ok).toBe(false);
    const d = derivedStats(s.hero);
    expect(d.attack).toBe(16);
    expect(d.maxHp).toBe(100);
    expect(s.hero.hp).toBe(100); // maxHp artışı HP'ye eklenir
    expect(d.attackSpeed).toBeCloseTo(1.07);
    expect(d.critChance).toBeCloseTo(0.085);
  });

  it('ekipman taban + affix bonusları', () => {
    const s = newGame(1);
    s.inventory.push(
      item({ uid: 100, slot: 'ring', attack: 3, affixes: [{ stat: 'str', value: 2 }, { stat: 'critPct', value: 5 }] }),
      item({ uid: 101, slot: 'armor', baseId: 'leatherArmor', armor: 4, hp: 10, affixes: [{ stat: 'maxHp', value: 20 }, { stat: 'attackSpeedPct', value: 10 }] }),
      item({ uid: 102, slot: 'amulet', baseId: 'boneNecklace', affixes: [{ stat: 'goldFindPct', value: 25 }, { stat: 'xpPct', value: 10 }, { stat: 'int', value: 5 }] }),
    );
    expect(actions.equip(s, 100).ok).toBe(true);
    expect(actions.equip(s, 101).ok).toBe(true);
    expect(actions.equip(s, 102).ok).toBe(true);
    const d = derivedStats(s.hero);
    expect(d.str).toBe(7);
    expect(d.attack).toBe(2 * 7 + 4 + 3);
    expect(d.armor).toBe(4);
    expect(d.maxHp).toBe(90 + 10 + 20);
    expect(d.attackSpeed).toBeCloseTo(1 + 0.05 + 0.1);
    expect(d.critChance).toBeCloseTo(0.075 + 0.05);
    expect(d.goldMult).toBeCloseTo(1.25);
    expect(d.xpMult).toBeCloseTo(1 + 0.1 + 0.1);
    expect(d).toEqual(computeDerived(s.hero));
  });

  it('seviye taban değerleri artırır', () => {
    const s = newGame(1);
    gainXp(s.hero, 50);
    const d = derivedStats(s.hero);
    expect(d.maxHp).toBe(96);
    expect(d.attack).toBe(15);
  });
});
