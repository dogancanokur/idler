import { render, h } from 'preact';
import { GameController } from './app/GameController';
import { createLocalStorage, createVisibilitySource, systemClock } from './platform';
import { DebugApp } from './ui/DebugApp';
import './ui/debug.css';

const controller = new GameController({
  clock: systemClock,
  storage: createLocalStorage(),
  visibility: createVisibilitySource(),
});

controller.boot();
controller.start();

// Kapanırken kaydet (visibilitychange->hidden zaten kaydeder; bu ek güvence).
window.addEventListener('beforeunload', () => controller.save());
window.addEventListener('pagehide', () => controller.save());

// Faz 3: izometrik renderer burada `controller.addLoopHook({ start, stop })` ile bağlanacak
// ve `controller.bus` olaylarını animasyon için tüketecek.

if (import.meta.env.DEV) {
  (window as unknown as { __idler: unknown }).__idler = {
    controller,
    get ticks() {
      return controller.ticks;
    },
    get running() {
      return controller.running;
    },
  };
}

render(h(DebugApp, { controller }), document.getElementById('app')!);
