import type { AffixStat, Slot } from '../types';

export interface ItemBaseDef {
  id: string;
  name: string;
  slot: Slot;
  /** Bu taban en erken hangi eşya seviyesinde düşer. */
  minIlvl: number;
  attack?: number;
  armor?: number;
  hp?: number;
}

/** 7 slot × 3 taban tip. Değerler ilvl 1 içindir; ilvl ile ölçeklenir (bkz. loot.ts). */
export const ITEM_BASES: readonly ItemBaseDef[] = [
  // Silah — saldırı
  { id: 'shortSword', name: 'Kısa Kılıç', slot: 'weapon', minIlvl: 1, attack: 4 },
  { id: 'mace', name: 'Gürz', slot: 'weapon', minIlvl: 4, attack: 5 },
  { id: 'battleAxe', name: 'Savaş Baltası', slot: 'weapon', minIlvl: 8, attack: 6 },
  // Kask — zırh
  { id: 'leatherCap', name: 'Deri Başlık', slot: 'helmet', minIlvl: 1, armor: 1 },
  { id: 'ironHelm', name: 'Demir Miğfer', slot: 'helmet', minIlvl: 4, armor: 1.5 },
  { id: 'knightHelm', name: 'Şövalye Miğferi', slot: 'helmet', minIlvl: 8, armor: 2 },
  // Zırh — zırh + can
  { id: 'leatherArmor', name: 'Deri Zırh', slot: 'armor', minIlvl: 1, armor: 2, hp: 5 },
  { id: 'chainMail', name: 'Zincir Zırh', slot: 'armor', minIlvl: 4, armor: 3, hp: 8 },
  { id: 'plateArmor', name: 'Plaka Zırh', slot: 'armor', minIlvl: 8, armor: 4, hp: 12 },
  // Eldiven — zırh + az saldırı
  { id: 'leatherGloves', name: 'Deri Eldiven', slot: 'gloves', minIlvl: 1, armor: 0.5, attack: 1 },
  { id: 'chainGloves', name: 'Zincir Eldiven', slot: 'gloves', minIlvl: 4, armor: 1, attack: 1 },
  { id: 'ironGauntlets', name: 'Demir Eldiven', slot: 'gloves', minIlvl: 8, armor: 1.5, attack: 1.5 },
  // Çizme — zırh + can
  { id: 'leatherBoots', name: 'Deri Çizme', slot: 'boots', minIlvl: 1, armor: 0.5, hp: 5 },
  { id: 'ironBoots', name: 'Demir Çizme', slot: 'boots', minIlvl: 4, armor: 1, hp: 6 },
  { id: 'knightGreaves', name: 'Şövalye Çizmesi', slot: 'boots', minIlvl: 8, armor: 1.5, hp: 8 },
  // Yüzük — saldırı
  { id: 'copperRing', name: 'Bakır Yüzük', slot: 'ring', minIlvl: 1, attack: 1 },
  { id: 'silverRing', name: 'Gümüş Yüzük', slot: 'ring', minIlvl: 4, attack: 1.5 },
  { id: 'goldRing', name: 'Altın Yüzük', slot: 'ring', minIlvl: 8, attack: 2 },
  // Kolye — can
  { id: 'boneNecklace', name: 'Kemik Kolye', slot: 'amulet', minIlvl: 1, hp: 10 },
  { id: 'silverAmulet', name: 'Gümüş Kolye', slot: 'amulet', minIlvl: 4, hp: 15 },
  { id: 'rubyAmulet', name: 'Yakut Kolye', slot: 'amulet', minIlvl: 8, hp: 20 },
];

export const ITEM_BASE_BY_ID: Readonly<Record<string, ItemBaseDef>> = Object.fromEntries(
  ITEM_BASES.map((b) => [b.id, b]),
);

export interface AffixDef {
  stat: AffixStat;
  name: string;
  /** değer ≈ (base + perLevel * ilvl) * rastgele(0.8..1.2) */
  base: number;
  perLevel: number;
  /** Gösterim: '+5 Güç' ya da '+%3 saldırı hızı' */
  pct: boolean;
}

export const AFFIXES: readonly AffixDef[] = [
  { stat: 'str', name: 'Güç', base: 1, perLevel: 0.4, pct: false },
  { stat: 'agi', name: 'Çeviklik', base: 1, perLevel: 0.4, pct: false },
  { stat: 'vit', name: 'Dayanıklılık', base: 1, perLevel: 0.4, pct: false },
  { stat: 'int', name: 'Zeka', base: 1, perLevel: 0.4, pct: false },
  { stat: 'attackSpeedPct', name: 'saldırı hızı', base: 2, perLevel: 0.15, pct: true },
  { stat: 'critPct', name: 'kritik şansı', base: 1, perLevel: 0.08, pct: true },
  { stat: 'maxHp', name: 'Max HP', base: 5, perLevel: 2.5, pct: false },
  { stat: 'armor', name: 'Zırh', base: 1, perLevel: 0.5, pct: false },
  { stat: 'goldFindPct', name: 'altın bulma', base: 3, perLevel: 0.3, pct: true },
  { stat: 'xpPct', name: 'XP', base: 2, perLevel: 0.2, pct: true },
];

export const AFFIX_BY_STAT: Readonly<Record<AffixStat, AffixDef>> = Object.fromEntries(
  AFFIXES.map((a) => [a.stat, a]),
) as Record<AffixStat, AffixDef>;
