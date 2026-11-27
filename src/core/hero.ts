import type { Hero } from './state';
import { SLOTS, STAT_KEYS, type AffixStat, type CombatStats, type StatKey } from './types';
import type { EventSink } from './events';

/** GDD 3.1: xpToNext(level) = floor(50 * level^1.6) */
export function xpToNext(level: number): number {
  return Math.floor(50 * Math.pow(level, 1.6));
}

export const STAT_POINTS_PER_LEVEL = 3;
export const BASE_CRIT_MULT = 1.5;
export const MAX_CRIT_CHANCE = 0.75;

export interface DerivedStats extends CombatStats {
  /** Ekipman dahil toplam statlar */
  str: number;
  agi: number;
  vit: number;
  int: number;
  /** Yetenek hasarı çarpanı (INT); yetenekler sonraki fazlarda */
  skillPower: number;
  /** XP kazanç çarpanı (INT + affix) */
  xpMult: number;
  /** Altın kazanç çarpanı (affix) */
  goldMult: number;
}

/** Ekipmandaki tüm affix + taban değerlerin toplamı */
export function equipmentTotals(hero: Hero): Record<AffixStat, number> & { baseAttack: number; baseArmor: number; baseHp: number } {
  const t = {
    str: 0, agi: 0, vit: 0, int: 0,
    attackSpeedPct: 0, critPct: 0, maxHp: 0, armor: 0, goldFindPct: 0, xpPct: 0,
    baseAttack: 0, baseArmor: 0, baseHp: 0,
  };
  for (const slot of SLOTS) {
    const it = hero.equipment[slot];
    if (!it) continue;
    const up = 1 + 0.1 * it.upgrade;
    t.baseAttack += it.attack * up;
    t.baseArmor += it.armor * up;
    t.baseHp += it.hp * up;
    for (const a of it.affixes) t[a.stat] += a.value;
  }
  return t;
}

/**
 * Türetilmiş statlar (GDD 3.1):
 *  maxHp      = 40 + 10*VIT + 6*(seviye-1) + ekipman HP
 *  attack     = 2*STR + (seviye-1) + ekipman saldırı
 *  attackSpeed= 1.0 * (1 + 0.01*AGI + %affix)
 *  critChance = 0.05 + 0.005*AGI + %affix   (max 0.75)
 *  armor      = ekipman zırh
 *  critMult   = 1.5
 */
export function computeDerived(hero: Hero): DerivedStats {
  const eq = equipmentTotals(hero);
  const str = hero.stats.str + eq.str;
  const agi = hero.stats.agi + eq.agi;
  const vit = hero.stats.vit + eq.vit;
  const int = hero.stats.int + eq.int;
  const lv = hero.level - 1;
  return {
    str, agi, vit, int,
    maxHp: Math.round(40 + 10 * vit + 6 * lv + eq.baseHp + eq.maxHp),
    attack: 2 * str + lv + eq.baseAttack,
    armor: eq.baseArmor + eq.armor,
    attackSpeed: 1.0 * (1 + 0.01 * agi + eq.attackSpeedPct / 100),
    critChance: Math.min(MAX_CRIT_CHANCE, 0.05 + 0.005 * agi + eq.critPct / 100),
    critMult: BASE_CRIT_MULT,
    skillPower: 1 + 0.01 * int,
    xpMult: 1 + 0.01 * int + eq.xpPct / 100,
    goldMult: 1 + eq.goldFindPct / 100,
  };
}

// Tek girdili önbellek: aynı kahraman nesnesi + aynı rev => yeniden hesaplama yok.
let cacheHero: Hero | null = null;
let cacheRev = -1;
let cacheStats: DerivedStats | null = null;

export function derivedStats(hero: Hero): DerivedStats {
  if (hero === cacheHero && hero.rev === cacheRev && cacheStats) return cacheStats;
  cacheStats = computeDerived(hero);
  cacheHero = hero;
  cacheRev = hero.rev;
  return cacheStats;
}

/** Stat/ekipman değişikliğinden sonra çağrılır; maxHp artışı kadar HP de artar. */
export function invalidateHero(hero: Hero): void {
  const before = derivedStats(hero).maxHp;
  hero.rev++;
  const after = derivedStats(hero).maxHp;
  if (after > before) hero.hp += after - before;
  if (hero.hp > after) hero.hp = after;
}

/** XP ekler, gerekirse seviye atlatır. Atlanan seviye sayısını döndürür. */
export function gainXp(hero: Hero, amount: number, sink?: EventSink): number {
  hero.xp += amount;
  let gained = 0;
  let need = xpToNext(hero.level);
  while (hero.xp >= need) {
    hero.xp -= need;
    hero.level++;
    hero.statPoints += STAT_POINTS_PER_LEVEL;
    gained++;
    need = xpToNext(hero.level);
  }
  if (gained > 0) {
    invalidateHero(hero);
    sink?.emit({ type: 'levelUp', level: hero.level });
  }
  return gained;
}

export function allocateStatPoints(hero: Hero, stat: StatKey, points = 1): boolean {
  if (!STAT_KEYS.includes(stat)) return false;
  if (!Number.isInteger(points) || points < 1 || points > hero.statPoints) return false;
  hero.stats[stat] += points;
  hero.statPoints -= points;
  invalidateHero(hero);
  return true;
}
