import { describe, expect, it } from 'vitest';
import { actions, derivedStats, generateItem, INVENTORY_CAP, newGame, sellValue } from '../src/core';

describe('envanter / ekipman', () => {
  it('equip yer değiştirir, unequip envantere koyar', () => {
    const s = newGame(3);
    const it = generateItem(s.rng, s, 5, 1);
    it.slot = 'weapon';
    it.baseId = 'mace';
    it.attack = 20;
    s.inventory.push(it);
    const oldUid = s.hero.equipment.weapon!.uid;
    expect(actions.equip(s, it.uid).ok).toBe(true);
    expect(s.hero.equipment.weapon!.uid).toBe(it.uid);
    expect(s.inventory.map((i) => i.uid)).toEqual([oldUid]);
    expect(derivedStats(s.hero).attack).toBe(30);
    expect(actions.unequip(s, 'weapon').ok).toBe(true);
    expect(s.hero.equipment.weapon).toBeNull();
    expect(s.inventory.length).toBe(2);
    expect(actions.unequip(s, 'weapon').ok).toBe(false);
    expect(actions.equip(s, 123456).ok).toBe(false);
  });

  it('envanter doluyken unequip olmaz', () => {
    const s = newGame(3);
    for (let i = 0; i < INVENTORY_CAP; i++) s.inventory.push(generateItem(s.rng, s, 1, 1));
    expect(actions.unequip(s, 'weapon').ok).toBe(false);
  });

  it('sell altın verir', () => {
    const s = newGame(3);
    const it = generateItem(s.rng, s, 10, 1, 2);
    s.inventory.push(it);
    expect(actions.sell(s, it.uid).ok).toBe(true);
    expect(s.gold).toBe(sellValue(it));
    expect(s.inventory.length).toBe(0);
    expect(actions.sell(s, it.uid).ok).toBe(false);
  });

  it('sellAllUpTo sadece seçilen nadirlik ve altını satar', () => {
    const s = newGame(3);
    s.inventory.push(generateItem(s.rng, s, 1, 1, 0), generateItem(s.rng, s, 1, 1, 1), generateItem(s.rng, s, 1, 1, 3));
    expect(actions.sellAllUpTo(s, 1)).toBe(2);
    expect(s.inventory.map((i) => i.rarity)).toEqual([3]);
  });
});
