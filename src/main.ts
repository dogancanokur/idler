import { render, h } from 'preact';
import { GameController } from './app/GameController';
import { createLocalStorage, createVisibilitySource, systemClock } from './platform';
import { EventLogStore } from './ui/eventLog';

const controller = new GameController({
  clock: systemClock,
  storage: createLocalStorage(),
  visibility: createVisibilitySource(),
});
// Olay günlüğü, boot'tan önce bağlanır (açılıştaki olaylar da yakalanır).
const log = new EventLogStore(controller.bus);

controller.boot();
controller.start();

// Kapanırken kaydet (visibilitychange->hidden zaten kaydeder; bu ek güvence).
window.addEventListener('beforeunload', () => controller.save());
window.addEventListener('pagehide', () => controller.save());

const debug = new URLSearchParams(location.search).get('debug') === '1';

if (import.meta.env.DEV) {
  (window as unknown as { __idler: unknown }).__idler = {
    controller,
    log,
    get ticks() {
      return controller.ticks;
    },
    get running() {
      return controller.running;
    },
    /** Pixi sahnesinin çizdiği kare sayısı (ticker durunca artmaz) */
    get frames() {
      const s = (this as { scene?: { stats: { frames: number } } }).scene;
      return s ? s.stats.frames : -1;
    },
  };
}

const root = document.getElementById('app')!;
if (debug) {
  void Promise.all([import('./ui/DebugApp'), import('./ui/debug.css')]).then(([m]) =>
    render(h(m.DebugApp, { controller }), root),
  );
} else {
  void Promise.all([import('./ui/GameApp'), import('./ui/game.css')]).then(([m]) =>
    render(h(m.GameApp, { controller, log }), root),
  );
}
