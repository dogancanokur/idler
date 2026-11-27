/** Çekirdek genel API'si. Render/UI katmanları buradan içe aktarır. */
export * from './types';
export * from './rng';
export * from './state';
export * from './hero';
export * from './combat';
export * from './dungeon';
export * from './loot';
export * from './sim';
export * from './save';
export * from './events';
export * from './format';
export * as actions from './actions';
export { DUNGEONS, DUNGEON_BY_ID, type DungeonDef } from './data/dungeons';
export { ENEMIES, ENEMY_BY_ID, type EnemyDef } from './data/enemies';
export { ITEM_BASES, ITEM_BASE_BY_ID, AFFIXES, type ItemBaseDef, type AffixDef } from './data/items';
export { gloryFor } from './prestige';
