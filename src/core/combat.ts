import { chance, range, type RngState } from './rng';
import type { Enemy } from './state';
import type { CombatStats } from './types';
import type { EventSink } from './events';

/** Savaş dışı iyileşme: max HP'nin %2'si / sn (GDD 4) */
export const REGEN_PCT_PER_SEC = 0.02;

/** Savaştaki bir parti üyesinin görünümü (kahraman veya ileride yoldaş). */
export interface Fighter {
  id: string;
  hp: number;
  /** Sonraki saldırıya kalan ms */
  timer: number;
  stats: CombatStats;
}

export function attackIntervalMs(attackSpeed: number): number {
  return 1000 / Math.max(0.05, attackSpeed);
}

/**
 * GDD 4: hasar = max(1, saldırı * rastgele(0.9..1.1) - zırh * 0.5), kritikse * critMult.
 * Sonuç tam sayıya yuvarlanır (en az 1).
 */
export function rollDamage(
  rng: RngState,
  attacker: Pick<CombatStats, 'attack' | 'critChance' | 'critMult'>,
  defenderArmor: number,
): { damage: number; crit: boolean } {
  const raw = attacker.attack * range(rng, 0.9, 1.1);
  const crit = chance(rng, attacker.critChance);
  let dmg = Math.max(1, raw - defenderArmor * 0.5);
  if (crit) dmg *= attacker.critMult;
  return { damage: Math.max(1, Math.round(dmg)), crit };
}

/** Parti en düşük HP'li (canlı) düşmana saldırır; eşitlikte öndeki. */
export function selectEnemyTarget(enemies: readonly Enemy[]): Enemy | null {
  let best: Enemy | null = null;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (!best || e.hp < best.hp) best = e;
  }
  return best;
}

/** Düşmanlar en öndeki (dizide ilk canlı) parti üyesine saldırır. */
export function selectPartyTarget(party: readonly Fighter[]): Fighter | null {
  for (const f of party) if (f.hp > 0) return f;
  return null;
}

export type CombatOutcome = 'ongoing' | 'won' | 'lost';

export interface CombatHooks {
  onEnemyKilled(enemy: Enemy): void;
}

export function enemyFighterId(e: Enemy): string {
  return `e${e.uid}`;
}

/**
 * Bir sabit adım savaş. Önce parti, sonra düşmanlar saldırır; her birim
 * zamanlayıcısı izin verdikçe (büyük dt'de birden fazla) saldırır.
 * Parti/düşman HP'leri yerinde güncellenir.
 */
export function combatTick(
  rng: RngState,
  party: Fighter[],
  enemies: Enemy[],
  dtMs: number,
  hooks: CombatHooks,
  sink?: EventSink,
): CombatOutcome {
  // Parti saldırır
  for (const f of party) {
    if (f.hp <= 0) continue;
    f.timer -= dtMs;
    const interval = attackIntervalMs(f.stats.attackSpeed);
    while (f.timer <= 0) {
      const target = selectEnemyTarget(enemies);
      if (!target) {
        f.timer = 0;
        break;
      }
      const { damage, crit } = rollDamage(rng, f.stats, target.armor);
      target.hp = Math.max(0, target.hp - damage);
      f.timer += interval;
      sink?.emit({ type: 'hit', source: f.id, target: enemyFighterId(target), damage, crit, targetHp: target.hp });
      if (target.hp <= 0) hooks.onEnemyKilled(target);
    }
  }
  if (!enemies.some((e) => e.hp > 0)) return 'won';

  // Düşmanlar saldırır
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    e.timer -= dtMs;
    const interval = attackIntervalMs(e.attackSpeed);
    while (e.timer <= 0) {
      const target = selectPartyTarget(party);
      if (!target) return 'lost';
      const { damage, crit } = rollDamage(rng, e, target.stats.armor);
      target.hp = Math.max(0, target.hp - damage);
      e.timer += interval;
      sink?.emit({ type: 'hit', source: enemyFighterId(e), target: target.id, damage, crit, targetHp: target.hp });
    }
  }
  return party.some((f) => f.hp > 0) ? 'ongoing' : 'lost';
}

/** Savaş dışı HP yenilenmesi */
export function regenHp(hp: number, maxHp: number, dtMs: number): number {
  if (hp >= maxHp) return maxHp;
  return Math.min(maxHp, hp + maxHp * REGEN_PCT_PER_SEC * (dtMs / 1000));
}
