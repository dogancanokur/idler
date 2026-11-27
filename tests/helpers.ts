import { createEnemy, ENEMY_BY_ID, startRun, spawnWave, type GameState } from '../src/core';

/** Koşu başlatıp hemen ilk dalgayı oluşturur. */
export function startFight(state: GameState, dungeonId = 'cellar', difficulty = 1, wave = 1): void {
  startRun(state, dungeonId, difficulty);
  state.run.wave = wave;
  spawnWave(state);
}

/** Mevcut dalgayı verilen düşmanlarla değiştirir. */
export function setEnemies(state: GameState, ids: string[], difficulty = state.run.difficulty): void {
  state.run.enemies = ids.map((id) => createEnemy(state, ENEMY_BY_ID[id]!, difficulty));
  state.run.phase = 'fighting';
}
