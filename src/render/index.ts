/**
 * İzometrik sahne (Faz 3). PixiJS'e bağlı kısımlar `IsoScene` içinde; saf mantık
 * (iso geometri, sheet matematiği, manifest) ayrı modüllerde ve testli.
 * UI bu modülü dinamik import eder (debug modu Pixi yüklemez).
 */
export type { LoopHook } from '../app/GameController';
export { IsoScene, MAX_FPS, type SceneStats } from './IsoScene';
export { AssetRegistry } from './AssetRegistry';
