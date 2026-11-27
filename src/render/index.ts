/**
 * Faz 3: PixiJS izometrik sahne buraya gelecek.
 * Bağlantı noktaları:
 *  - controller.addLoopHook({ start, stop }) -> PixiJS ticker görünürlükle başlar/durur (max 30 FPS)
 *  - controller.bus.on(e => ...) veya bus.since(seq) -> hit/kill/loot/levelUp animasyonları
 *  - controller.state (salt okunur) -> run.enemies, run.phase, hero.hp
 */
export type { LoopHook } from '../app/GameController';
