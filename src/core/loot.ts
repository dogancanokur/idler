import { AFFIXES, AFFIX_BY_STAT, ITEM_BASES, ITEM_BASE_BY_ID } from './data/items';
import { chance, int, pick, range, weightedIndex, type RngState } from './rng';
import { RARITY_NAMES, SLOTS, type Affix, type Item, type Rarity } from './types';

/** GDD 7.1 taban ağırlıklar: Sıradan..Efsanevi */
export const BASE_RARITY_WEIGHTS: readonly number[] = [60, 25, 10, 4, 1];
/** Nadirliğe göre rastgele özellik sayısı */
export const AFFIX_COUNT: readonly number[] = [0, 1, 2, 3, 4];
/** Nadirliğe göre taban stat çarpanı */
export const RARITY_BASE_MULT: readonly number[] = [1, 1.1, 1.25, 1.4, 1.6];
/** Nadirliğe göre satış değeri çarpanı */
export const RARITY_SELL_MULT: readonly number[] = [1, 2, 4, 8, 16];

/** Normal düşmanın eşya düşürme şansı */
export const ITEM_DROP_CHANCE = 0.08;
/** Normal düşmanın dungeon hammaddesi düşürme şansı */
export const MATERIAL_DROP_CHANCE = 0.15;
/** Boss için nadirlik hesabında zorluğa eklenen bonus */
export const BOSS_RARITY_BONUS = 5;

/**
 * Zorluk arttıkça ağırlıklar üst nadirliğe kayar.
 * t = zorluk-1;  w0 = 60 / (1 + 0.05t);  wi = base_i * (1 + 0.1 * t * i)  (i >= 1)
 * d=1: 60/25/10/4/1 (GDD ile birebir). d=11: ~40/50/30/16/5.
 */
export function rarityWeights(difficulty: number): number[] {
  const t = Math.max(0, difficulty - 1);
  return BASE_RARITY_WEIGHTS.map((w, i) => (i === 0 ? w / (1 + 0.05 * t) : w * (1 + 0.1 * t * i)));
}

export function rollRarity(rng: RngState, difficulty: number): Rarity {
  return weightedIndex(rng, rarityWeights(difficulty)) as Rarity;
}

/** Taban stat ölçeklemesi: değer * (1 + 0.25*(ilvl-1)) * nadirlik çarpanı */
export function scaleBase(value: number, ilvl: number, rarity: Rarity): number {
  if (!value) return 0;
  return Math.max(1, Math.round(value * (1 + 0.25 * (ilvl - 1)) * RARITY_BASE_MULT[rarity]! * 10) / 10);
}

export function rollAffixes(rng: RngState, count: number, ilvl: number): Affix[] {
  const pool = AFFIXES.slice();
  const out: Affix[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(range(rng, 0, pool.length));
    const def = pool.splice(idx, 1)[0]!;
    const value = Math.max(1, Math.round((def.base + def.perLevel * ilvl) * range(rng, 0.8, 1.2)));
    out.push({ stat: def.stat, value });
  }
  return out;
}

export interface UidSource {
  nextUid: number;
}

/**
 * Rastgele eşya üretir.
 * @param rarityDifficulty nadirlik ağırlıkları için kullanılan zorluk (boss'ta bonuslu)
 */
export function generateItem(
  rng: RngState,
  uids: UidSource,
  ilvl: number,
  rarityDifficulty: number,
  forcedRarity?: Rarity,
): Item {
  const slot = pick(rng, SLOTS);
  const bases = ITEM_BASES.filter((b) => b.slot === slot && b.minIlvl <= ilvl);
  const base = pick(rng, bases.length ? bases : ITEM_BASES.filter((b) => b.slot === slot));
  const rarity = forcedRarity ?? rollRarity(rng, rarityDifficulty);
  return {
    uid: uids.nextUid++,
    baseId: base.id,
    slot,
    rarity,
    ilvl,
    attack: scaleBase(base.attack ?? 0, ilvl, rarity),
    armor: scaleBase(base.armor ?? 0, ilvl, rarity),
    hp: scaleBase(base.hp ?? 0, ilvl, rarity),
    affixes: rollAffixes(rng, AFFIX_COUNT[rarity]!, ilvl),
    upgrade: 0,
  };
}

export function sellValue(item: Item): number {
  return Math.floor((3 + item.ilvl * 2) * RARITY_SELL_MULT[item.rarity]! * (1 + 0.1 * item.upgrade));
}

export function itemName(item: Item): string {
  const base = ITEM_BASE_BY_ID[item.baseId];
  const n = base ? base.name : item.baseId;
  return item.upgrade > 0 ? `${n} +${item.upgrade}` : n;
}

export function rarityName(r: Rarity): string {
  return RARITY_NAMES[r];
}

export function affixText(a: Affix): string {
  const def = AFFIX_BY_STAT[a.stat];
  return def.pct ? `+%${a.value} ${def.name}` : `+${a.value} ${def.name}`;
}

/** Normal düşman öldürünce eşya düşer mi */
export function rollItemDrop(rng: RngState): boolean {
  return chance(rng, ITEM_DROP_CHANCE);
}

/** Boss: 1 garanti eşya + %50 ikinci */
export function bossItemCount(rng: RngState): number {
  return chance(rng, 0.5) ? 2 : 1;
}

export function bossMaterialAmount(rng: RngState): number {
  return int(rng, 3, 5);
}
