/**
 * Oyuncu eylemleri — UI bunları çağırır. Hepsi GameState'i yerinde değiştirir,
 * geçersiz istekte state'e dokunmadan { ok: false, reason } döner.
 */
import { endRunRetreat, isDungeonUnlocked, maxStartDifficulty, startRun } from './dungeon';
import type { EventSink } from './events';
import { allocateStatPoints, invalidateHero } from './hero';
import { sellValue } from './loot';
import { INVENTORY_CAP, type GameState } from './state';
import { DUNGEON_BY_ID } from './data/dungeons';
import type { Slot, StatKey } from './types';

export type ActionResult = { ok: true } | { ok: false; reason: string };

const OK: ActionResult = { ok: true };
const fail = (reason: string): ActionResult => ({ ok: false, reason });

export function enterDungeon(state: GameState, dungeonId: string, difficulty = 1, sink?: EventSink): ActionResult {
  if (!DUNGEON_BY_ID[dungeonId]) return fail('Bilinmeyen dungeon');
  if (!isDungeonUnlocked(state, dungeonId)) return fail('Dungeon kilitli');
  if (state.run.phase === 'recovering') return fail('Kahraman iyileşiyor');
  const max = maxStartDifficulty(state, dungeonId);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > max) return fail(`Zorluk 1..${max} olmalı`);
  if (state.run.phase !== 'idle') endRunRetreat(state, sink);
  startRun(state, dungeonId, difficulty, sink);
  return OK;
}

/** Dungeon'dan çık; taşınan loot güvenceye alınır. */
export function retreat(state: GameState, sink?: EventSink): ActionResult {
  if (state.run.phase !== 'fighting' && state.run.phase !== 'resting') return fail('Dungeon içinde değil');
  endRunRetreat(state, sink);
  return OK;
}

export function equip(state: GameState, uid: number): ActionResult {
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) return fail('Eşya envanterde yok');
  const item = state.inventory[idx]!;
  const old = state.hero.equipment[item.slot];
  state.inventory.splice(idx, 1);
  if (old) state.inventory.splice(idx, 0, old);
  state.hero.equipment[item.slot] = item;
  invalidateHero(state.hero);
  return OK;
}

export function unequip(state: GameState, slot: Slot): ActionResult {
  const item = state.hero.equipment[slot];
  if (!item) return fail('Slot boş');
  if (state.inventory.length >= INVENTORY_CAP) return fail('Envanter dolu');
  state.hero.equipment[slot] = null;
  state.inventory.push(item);
  invalidateHero(state.hero);
  return OK;
}

export function sell(state: GameState, uid: number): ActionResult {
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) return fail('Eşya envanterde yok');
  const [item] = state.inventory.splice(idx, 1);
  const v = sellValue(item!);
  state.gold += v;
  state.stats.goldEarned += v;
  return OK;
}

/** Verilen nadirlik ve altındaki tüm envanter eşyalarını satar; satılan adedi döndürür. */
export function sellAllUpTo(state: GameState, maxRarity: number): number {
  let n = 0;
  for (const it of state.inventory.slice()) {
    if (it.rarity <= maxRarity && sell(state, it.uid).ok) n++;
  }
  return n;
}

export function allocateStat(state: GameState, stat: StatKey, points = 1): ActionResult {
  return allocateStatPoints(state.hero, stat, points) ? OK : fail('Yetersiz stat puanı');
}

export function toggleAutoReenter(state: GameState, value?: boolean): ActionResult {
  state.settings.autoReenter = value ?? !state.settings.autoReenter;
  return OK;
}
