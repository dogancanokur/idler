import { describe, expect, it } from 'vitest';
import { EventBus, newGame, type Item } from '../src/core';
import { compareWithEquipped, formatDiff, upgradeScore } from '../src/ui/itemCompare';
import { EventLogStore, eventToLog } from '../src/ui/eventLog';
import { uiSkin } from '../src/ui/uiSkin';
import { AssetManifest } from '../src/render/manifest';

const sword = (attack: number, extra: Partial<Item> = {}): Item => ({
  uid: 999,
  baseId: 'shortSword',
  slot: 'weapon',
  rarity: 1,
  ilvl: 3,
  attack,
  armor: 0,
  hp: 0,
  affixes: [],
  upgrade: 0,
  ...extra,
});

describe('eşya karşılaştırma', () => {
  it('daha güçlü silah pozitif saldırı farkı verir, kahramanı değiştirmez', () => {
    const s = newGame(1);
    const before = JSON.stringify(s.hero);
    const d = compareWithEquipped(s.hero, sword(10));
    expect(JSON.stringify(s.hero)).toBe(before);
    const atk = d.find((x) => x.key === 'attack')!;
    expect(atk.diff).toBeCloseTo(6); // 4 → 10
    expect(formatDiff(atk)).toBe('+6.0');
    expect(upgradeScore(d)).toBeGreaterThan(0);
  });

  it('affix ve zayıf eşya: negatif fark ve stat satırları', () => {
    const s = newGame(1);
    const d = compareWithEquipped(s.hero, sword(2, { affixes: [{ stat: 'vit', value: 3 }, { stat: 'critPct', value: 2 }] }));
    expect(d.find((x) => x.key === 'attack')!.diff).toBeCloseTo(-2);
    expect(d.find((x) => x.key === 'vit')!.diff).toBe(3);
    expect(d.find((x) => x.key === 'maxHp')!.diff).toBe(30);
    const crit = d.find((x) => x.key === 'critChance')!;
    expect(formatDiff(crit)).toBe('+%2.0');
    expect(formatDiff(d.find((x) => x.key === 'attack')!)).toBe('−2.0');
  });

  it('aynı eşya → fark yok; boş slota takmak sadece artı', () => {
    const s = newGame(1);
    expect(compareWithEquipped(s.hero, s.hero.equipment.weapon!)).toEqual([]);
    const ring: Item = { ...sword(2), slot: 'ring', baseId: 'copperRing' };
    expect(compareWithEquipped(s.hero, ring).every((x) => x.diff > 0)).toBe(true);
  });
});

describe('olay günlüğü', () => {
  it('vuruşları atlar, anlamlı olayları Türkçe yazar, kapasiteyi korur', () => {
    const bus = new EventBus(50);
    const log = new EventLogStore(bus, 3, () => 0);
    bus.emit({ type: 'hit', source: 'hero', target: 'e1', damage: 5, crit: false, targetHp: 1 });
    expect(log.list().length).toBe(0);
    bus.emit({ type: 'levelUp', level: 2 });
    bus.emit({ type: 'heroDeath', lostItems: 4, recoveryMs: 1000 });
    bus.emit({ type: 'heroRecovered' });
    bus.emit({ type: 'unlock', dungeonId: 'goblinCave' });
    const l = log.list();
    expect(l.length).toBe(3);
    expect(l[0]!.text).toContain('Goblin Mağarası');
    expect(log.lastLostItems).toBe(4);
    expect(eventToLog({ type: 'waveStart', dungeonId: 'cellar', difficulty: 2, wave: 10, enemies: [], seq: 1 })!.tone).toBe('bad');
    expect(eventToLog({ type: 'waveStart', dungeonId: 'cellar', difficulty: 2, wave: 3, enemies: [], seq: 1 })).toBeNull();
  });
});

describe('UI derisi (asset varsa)', () => {
  it('grup tamamen varsa sınıf + CSS değişkeni, eksikse saf CSS', () => {
    expect(uiSkin(null, './').className).toBe('');
    const btns = ['btn_normal', 'btn_hover', 'btn_pressed', 'btn_disabled'].map((b) => `ui/${b}.png`);
    const skin = uiSkin(new AssetManifest([...btns, 'ui/panel_cerceve.png']), './');
    expect(skin.className).toBe('ui-btn');
    expect(skin.vars['--img-btn']).toBe('url("./assets/ui/btn_normal.png")');
    expect(skin.vars['--img-panel']).toBeUndefined();
  });
});
