import { runStep } from './dungeon';
import type { EventSink } from './events';
import type { GameState } from './state';
import { MATERIAL_IDS, emptyMaterials, type Materials } from './types';

/** Ön plan sabit adımı (GDD 12.5) */
export const TICK_MS = 100;
/** Catch-up adımı */
export const CATCHUP_STEP_MS = 1000;
/** Offline süre limiti (GDD 11; Hazine ileride artırır) */
export const BASE_OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;

export function offlineCapMs(_state: GameState): number {
  return BASE_OFFLINE_CAP_MS;
}

/** Simülasyonu dtMs kadar ilerletir (tek adım). Saf; DOM bilmez. */
export function step(state: GameState, dtMs: number, sink?: EventSink): void {
  if (dtMs <= 0) return;
  state.simTime += dtMs;
  runStep(state, dtMs, sink);
}

export interface ProgressSummary {
  /** İstenen süre */
  elapsedMs: number;
  /** Gerçekte simüle edilen süre (limitle kırpılmış) */
  simulatedMs: number;
  capped: boolean;
  gold: number;
  xp: number;
  levels: number;
  kills: number;
  wavesCleared: number;
  bossKills: number;
  deaths: number;
  itemsFound: number;
  itemsLost: number;
  itemsAutoSold: number;
  /** Köye güvenle aktarılan hammaddeler */
  materials: Materials;
}

interface Snapshot {
  stats: GameState['stats'];
  level: number;
  materials: Materials;
}

function snapshot(state: GameState): Snapshot {
  return { stats: { ...state.stats }, level: state.hero.level, materials: { ...state.materials } };
}

export function summarize(before: Snapshot, state: GameState, elapsedMs: number, simulatedMs: number): ProgressSummary {
  const s = state.stats;
  const b = before.stats;
  const materials = emptyMaterials();
  for (const m of MATERIAL_IDS) materials[m] = state.materials[m] - before.materials[m];
  return {
    elapsedMs,
    simulatedMs,
    capped: simulatedMs < elapsedMs,
    gold: s.goldEarned - b.goldEarned,
    xp: s.xpEarned - b.xpEarned,
    levels: state.hero.level - before.level,
    kills: s.kills - b.kills,
    wavesCleared: s.wavesCleared - b.wavesCleared,
    bossKills: s.bossKills - b.bossKills,
    deaths: s.deaths - b.deaths,
    itemsFound: s.itemsFound - b.itemsFound,
    itemsLost: s.itemsLost - b.itemsLost,
    itemsAutoSold: s.itemsAutoSold - b.itemsAutoSold,
    materials,
  };
}

export interface CatchUpOptions {
  stepMs?: number;
  capMs?: number;
  sink?: EventSink;
}

/**
 * Geçen süreyi tek seferde simüle eder (offline / pencere gizliyken).
 * 8 saat = 28 800 adım (1 sn); testte < 1 sn sürer.
 */
export function catchUp(state: GameState, elapsedMs: number, opts: CatchUpOptions = {}): ProgressSummary {
  const stepMs = opts.stepMs ?? CATCHUP_STEP_MS;
  const cap = opts.capMs ?? offlineCapMs(state);
  const target = Math.max(0, Math.min(elapsedMs, cap));
  const before = snapshot(state);
  let left = target;
  while (left > 0) {
    const dt = Math.min(stepMs, left);
    step(state, dt, opts.sink);
    left -= dt;
  }
  return summarize(before, state, Math.max(0, elapsedMs), target);
}

export function isSummaryEmpty(s: ProgressSummary): boolean {
  return s.gold === 0 && s.xp === 0 && s.kills === 0 && s.itemsFound === 0 && s.deaths === 0;
}
