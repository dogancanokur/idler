/** Çekirdekte paylaşılan temel tipler. */

export const SLOTS = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'ring', 'amulet'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_NAMES: Record<Slot, string> = {
  weapon: 'Silah',
  helmet: 'Kask',
  armor: 'Zırh',
  gloves: 'Eldiven',
  boots: 'Çizme',
  ring: 'Yüzük',
  amulet: 'Kolye',
};

/** 0 Sıradan, 1 Kaliteli, 2 Nadir, 3 Destansı, 4 Efsanevi */
export type Rarity = 0 | 1 | 2 | 3 | 4;
export const RARITIES: readonly Rarity[] = [0, 1, 2, 3, 4];
export const RARITY_NAMES = ['Sıradan', 'Kaliteli', 'Nadir', 'Destansı', 'Efsanevi'] as const;
export const RARITY_COLORS = ['#9d9d9d', '#3fbf3f', '#3f7fff', '#a335ee', '#ff8000'] as const;

export const STAT_KEYS = ['str', 'agi', 'vit', 'int'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_NAMES: Record<StatKey, string> = {
  str: 'Güç',
  agi: 'Çeviklik',
  vit: 'Dayanıklılık',
  int: 'Zeka',
};

/** Affix istatistikleri. `Pct` ile bitenler yüzde puanıdır (3 = %3). */
export type AffixStat =
  | StatKey
  | 'attackSpeedPct'
  | 'critPct'
  | 'maxHp'
  | 'armor'
  | 'goldFindPct'
  | 'xpPct';

export const MATERIAL_IDS = [
  'wood',
  'stone',
  'bone',
  'ironOre',
  'soulEssence',
  'steel',
  'dragonScale',
] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];
export type Materials = Record<MaterialId, number>;

export const MATERIAL_NAMES: Record<MaterialId, string> = {
  wood: 'Odun',
  stone: 'Taş',
  bone: 'Kemik',
  ironOre: 'Demir cevheri',
  soulEssence: 'Ruh özü',
  steel: 'Çelik',
  dragonScale: 'Ejderha pulu',
};

export function emptyMaterials(): Materials {
  return { wood: 0, stone: 0, bone: 0, ironOre: 0, soulEssence: 0, steel: 0, dragonScale: 0 };
}

export interface Affix {
  stat: AffixStat;
  value: number;
}

export interface Item {
  uid: number;
  baseId: string;
  slot: Slot;
  rarity: Rarity;
  /** eşya seviyesi = dungeon temel seviyesi + zorluk */
  ilvl: number;
  /** Taban değerler (üretim anında hesaplanıp saklanır). */
  attack: number;
  armor: number;
  hp: number;
  affixes: Affix[];
  /** Demirci güçlendirmesi +0..+10 (Faz 4'te). */
  upgrade: number;
}

/** Savaştaki tüm birimlerin ortak savaş statları. */
export interface CombatStats {
  maxHp: number;
  attack: number;
  armor: number;
  /** saldırı / sn */
  attackSpeed: number;
  critChance: number;
  critMult: number;
}
