import { DUNGEONS, DUNGEON_BY_ID, type DungeonDef } from './data/dungeons';
import { ENEMY_BY_ID, type EnemyDef } from './data/enemies';
import { attackIntervalMs, combatTick, regenHp, type Fighter } from './combat';
import { derivedStats, gainXp } from './hero';
import {
  bossItemCount,
  bossMaterialAmount,
  BOSS_RARITY_BONUS,
  generateItem,
  MATERIAL_DROP_CHANCE,
  rollItemDrop,
  sellValue,
} from './loot';
import { chance, range, weightedIndex } from './rng';
import { emptyRun, INVENTORY_CAP, type Enemy, type GameState } from './state';
import { emptyMaterials, MATERIAL_IDS } from './types';
import type { EventSink } from './events';

/** Dalgalar arası minimum bekleme (yürüme animasyonu için de süre) */
export const WAVE_GAP_MS = 1500;
/** Dungeon'a girişte ilk dalgaya kadar bekleme */
export const RUN_START_DELAY_MS = 1000;
/** Dinlenme: HP bu oranın altındaysa sonraki dalga beklenir */
export const REST_HP_THRESHOLD = 0.7;
/** Her N dalgada bir taşınan loot köye aktarılır (+ boss) */
export const SECURE_EVERY_WAVES = 3;
/** Dalga başına en fazla düşman */
export const MAX_WAVE_SIZE = 4;

/** GDD 4: düşman hp/attack *= 1.15^(zorluk-1) */
export function enemyScale(difficulty: number): number {
  return Math.pow(1.15, difficulty - 1);
}

/** Altın/XP ödül ölçeği (düşman gücünden yavaş büyür) */
export function rewardScale(difficulty: number): number {
  return Math.pow(1.12, difficulty - 1);
}

/** GDD 6: iyileşme süresi = 30 sn + 5 sn * seviye (Şifahane ileride kısaltır) */
export function recoveryTimeMs(level: number): number {
  return 30_000 + 5_000 * level;
}

export function getDungeon(id: string): DungeonDef {
  const d = DUNGEON_BY_ID[id];
  if (!d) throw new Error(`Bilinmeyen dungeon: ${id}`);
  return d;
}

export function bossWave(d: DungeonDef): number {
  return d.normalWaves + 1;
}

export function isBossWave(d: DungeonDef, wave: number): boolean {
  return wave === bossWave(d);
}

export function isDungeonUnlocked(state: GameState, id: string): boolean {
  return state.dungeons[id]?.unlocked ?? false;
}

/** Oyuncunun seçebileceği en yüksek başlangıç zorluğu */
export function maxStartDifficulty(state: GameState, id: string): number {
  return (state.dungeons[id]?.bestCleared ?? 0) + 1;
}

/** Kilit kuralları: önceki dungeon'ın `unlock.difficulty` zorluğu temizlenince açılır. */
export function updateUnlocks(state: GameState, sink?: EventSink): void {
  for (const d of DUNGEONS) {
    const p = state.dungeons[d.id];
    if (!p || p.unlocked || !d.unlock) continue;
    const req = state.dungeons[d.unlock.dungeonId];
    if (req && req.bestCleared >= d.unlock.difficulty) {
      p.unlocked = true;
      sink?.emit({ type: 'unlock', dungeonId: d.id });
    }
  }
}

export function createEnemy(state: GameState, def: EnemyDef, difficulty: number): Enemy {
  const s = enemyScale(difficulty);
  const hp = Math.round(def.hp * s);
  return {
    uid: state.nextUid++,
    defId: def.id,
    hp,
    maxHp: hp,
    attack: def.attack * s,
    armor: def.armor * (1 + 0.5 * (s - 1)),
    attackSpeed: def.attackSpeed,
    critChance: def.critChance,
    critMult: 1.5,
    boss: !!def.boss,
    timer: attackIntervalMs(def.attackSpeed) * range(state.rng, 0.6, 1.0),
  };
}

/** Normal dalga düşman tanımları (deterministik, state.rng'den). */
export function rollWaveDefs(state: GameState, d: DungeonDef, wave: number): EnemyDef[] {
  if (isBossWave(d, wave)) return [ENEMY_BY_ID[d.boss]!];
  const pool = d.enemies.map((id) => ENEMY_BY_ID[id]!).filter((e) => e.minWave <= wave);
  const eligible = pool.length ? pool : [ENEMY_BY_ID[d.enemies[0]!]!];
  let count = 1 + Math.floor((wave - 1) / 3);
  if (chance(state.rng, 0.3)) count++;
  count = Math.min(MAX_WAVE_SIZE, count);
  const weights = eligible.map((e) => e.weight);
  const out: EnemyDef[] = [];
  for (let i = 0; i < count; i++) out.push(eligible[weightedIndex(state.rng, weights)]!);
  return out;
}

export function spawnWave(state: GameState, sink?: EventSink): void {
  const run = state.run;
  const d = getDungeon(run.dungeonId!);
  const defs = rollWaveDefs(state, d, run.wave);
  run.enemies = defs.map((def) => createEnemy(state, def, run.difficulty));
  run.phase = 'fighting';
  run.heroTimer = attackIntervalMs(derivedStats(state.hero).attackSpeed) * 0.5;
  sink?.emit({
    type: 'waveStart',
    dungeonId: d.id,
    difficulty: run.difficulty,
    wave: run.wave,
    enemies: defs.map((e) => e.id),
  });
}

/** Dungeon koşusu başlatır (doğrulama actions.ts'de). */
export function startRun(state: GameState, dungeonId: string, difficulty: number, sink?: EventSink): void {
  const run = emptyRun();
  run.phase = 'resting';
  run.dungeonId = dungeonId;
  run.difficulty = difficulty;
  run.wave = 1;
  run.phaseTimer = RUN_START_DELAY_MS;
  state.run = run;
  state.lastDungeon = { id: dungeonId, difficulty };
  sink?.emit({ type: 'runStart', dungeonId, difficulty });
}

/** Taşınan loot'u köye aktarır. Envanter doluysa fazlası otomatik satılır. */
export function secureLoot(state: GameState, sink?: EventSink): void {
  const c = state.run.carried;
  let autoSold = 0;
  const count = c.items.length;
  for (const it of c.items) {
    if (state.inventory.length < INVENTORY_CAP) state.inventory.push(it);
    else {
      const v = sellValue(it);
      state.gold += v;
      state.stats.goldEarned += v;
      autoSold++;
    }
  }
  state.stats.itemsAutoSold += autoSold;
  for (const m of MATERIAL_IDS) state.materials[m] += c.materials[m];
  state.run.carried = { items: [], materials: emptyMaterials() };
  if (count > 0 || autoSold > 0) sink?.emit({ type: 'secured', items: count, autoSold });
}

function onEnemyKilled(state: GameState, enemy: Enemy, sink?: EventSink): void {
  const def = ENEMY_BY_ID[enemy.defId]!;
  const run = state.run;
  const d = getDungeon(run.dungeonId!);
  const hs = derivedStats(state.hero);
  const rs = rewardScale(run.difficulty);
  const gold = Math.max(1, Math.round(def.gold * rs * hs.goldMult * range(state.rng, 0.8, 1.2)));
  const xp = Math.max(1, Math.round(def.xp * rs * hs.xpMult));
  state.gold += gold;
  state.stats.goldEarned += gold;
  state.stats.xpEarned += xp;
  state.stats.kills++;
  if (enemy.boss) state.stats.bossKills++;
  sink?.emit({ type: 'kill', target: `e${enemy.uid}`, defId: def.id, boss: enemy.boss, gold, xp });
  state.stats.levelUps += gainXp(state.hero, xp, sink);

  const ilvl = d.baseLevel + run.difficulty;
  const items = enemy.boss ? bossItemCount(state.rng) : rollItemDrop(state.rng) ? 1 : 0;
  const rarityDiff = run.difficulty + (enemy.boss ? BOSS_RARITY_BONUS : 0);
  for (let i = 0; i < items; i++) {
    const it = generateItem(state.rng, state, ilvl, rarityDiff);
    run.carried.items.push(it);
    state.stats.itemsFound++;
    sink?.emit({ type: 'loot', item: it });
  }
  const mat = enemy.boss ? bossMaterialAmount(state.rng) : chance(state.rng, MATERIAL_DROP_CHANCE) ? 1 : 0;
  if (mat > 0) {
    run.carried.materials[d.material] += mat;
    sink?.emit({ type: 'material', material: d.material, amount: mat });
  }
}

function onWaveCleared(state: GameState, sink?: EventSink): void {
  const run = state.run;
  const d = getDungeon(run.dungeonId!);
  state.stats.wavesCleared++;
  run.wavesThisRun++;
  run.enemies = [];
  sink?.emit({ type: 'waveCleared', dungeonId: d.id, difficulty: run.difficulty, wave: run.wave });
  if (isBossWave(d, run.wave)) {
    const p = state.dungeons[d.id]!;
    p.bestCleared = Math.max(p.bestCleared, run.difficulty);
    p.clears++;
    sink?.emit({ type: 'dungeonCleared', dungeonId: d.id, difficulty: run.difficulty });
    secureLoot(state, sink);
    updateUnlocks(state, sink);
    run.difficulty++;
    run.wave = 1;
  } else {
    if (run.wave % SECURE_EVERY_WAVES === 0) secureLoot(state, sink);
    run.wave++;
  }
  run.phase = 'resting';
  run.phaseTimer = WAVE_GAP_MS;
}

function onHeroDeath(state: GameState, sink?: EventSink): void {
  const lost = state.run.carried.items.length;
  state.stats.deaths++;
  state.stats.itemsLost += lost;
  const ms = recoveryTimeMs(state.hero.level);
  const run = emptyRun();
  run.phase = 'recovering';
  run.phaseTimer = ms;
  run.phaseDuration = ms;
  state.run = run; // taşınan loot burada kaybolur
  state.hero.hp = 0;
  sink?.emit({ type: 'heroDeath', lostItems: lost, recoveryMs: ms });
  sink?.emit({ type: 'runEnd', reason: 'death' });
}

/** Geri çekilme: taşınan loot güvenceye alınır, köye dönülür. */
export function endRunRetreat(state: GameState, sink?: EventSink): void {
  secureLoot(state, sink);
  state.run = emptyRun();
  sink?.emit({ type: 'runEnd', reason: 'retreat' });
}

/** Parti görünümü: şimdilik sadece kahraman (Faz 6'da yoldaşlar eklenecek; ön sıradakiler başta). */
function buildParty(state: GameState): Fighter[] {
  return [{ id: 'hero', hp: state.hero.hp, timer: state.run.heroTimer, stats: derivedStats(state.hero) }];
}

function writeBackParty(state: GameState, party: Fighter[], heroHpBefore: number): void {
  const h = party[0]!;
  // Tick içinde seviye atlanırsa invalidateHero state.hero.hp'ye maxHp artışını ekledi; koru.
  const levelUpBonus = state.hero.hp - heroHpBefore;
  const maxHp = derivedStats(state.hero).maxHp;
  state.hero.hp = h.hp > 0 ? Math.min(maxHp, h.hp + Math.max(0, levelUpBonus)) : 0;
  state.run.heroTimer = h.timer;
}

/** Dungeon/köy durum makinesinin bir adımı. */
export function runStep(state: GameState, dtMs: number, sink?: EventSink): void {
  const run = state.run;
  const hero = state.hero;
  const maxHp = derivedStats(hero).maxHp;
  switch (run.phase) {
    case 'idle':
      hero.hp = regenHp(hero.hp, maxHp, dtMs);
      return;
    case 'recovering':
      hero.hp = regenHp(hero.hp, maxHp, dtMs);
      run.phaseTimer -= dtMs;
      if (run.phaseTimer <= 0) {
        hero.hp = maxHp;
        sink?.emit({ type: 'heroRecovered' });
        const last = state.lastDungeon;
        if (state.settings.autoReenter && last && isDungeonUnlocked(state, last.id)) {
          startRun(state, last.id, Math.min(last.difficulty, maxStartDifficulty(state, last.id)), sink);
        } else {
          state.run = emptyRun();
        }
      }
      return;
    case 'resting':
      hero.hp = regenHp(hero.hp, maxHp, dtMs);
      run.phaseTimer -= dtMs;
      if (run.phaseTimer <= 0 && hero.hp >= maxHp * REST_HP_THRESHOLD) spawnWave(state, sink);
      return;
    case 'fighting': {
      const hpBefore = hero.hp;
      const party = buildParty(state);
      const outcome = combatTick(state.rng, party, run.enemies, dtMs, { onEnemyKilled: (e) => onEnemyKilled(state, e, sink) }, sink);
      writeBackParty(state, party, hpBefore);
      if (outcome === 'won') onWaveCleared(state, sink);
      else if (outcome === 'lost') onHeroDeath(state, sink);
      return;
    }
  }
}

