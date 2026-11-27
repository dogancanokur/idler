/**
 * Pencere görünürlüğü: document.visibilitychange + (Tauri'de) pencere küçültme.
 * Görünür = sekme görünür VE pencere küçültülmemiş.
 * Not: odak kaybı görünmezlik sayılmaz (oyun ikinci ekranda açık olabilir).
 */
export interface VisibilitySource {
  isVisible(): boolean;
  subscribe(cb: (visible: boolean) => void): () => void;
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function createVisibilitySource(): VisibilitySource {
  const listeners = new Set<(v: boolean) => void>();
  let minimized = false;
  let last = compute();

  function docVisible(): boolean {
    return typeof document === 'undefined' || document.visibilityState !== 'hidden';
  }
  function compute(): boolean {
    return docVisible() && !minimized;
  }
  function update(): void {
    const v = compute();
    if (v === last) return;
    last = v;
    for (const l of listeners) l(v);
  }

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', update);

  if (isTauri()) {
    // Dinamik import: web build'de Tauri API'si hiç yüklenmez.
    void import('@tauri-apps/api/window')
      .then(async ({ getCurrentWindow }) => {
        const win = getCurrentWindow();
        const check = async (): Promise<void> => {
          try {
            minimized = await win.isMinimized();
          } catch {
            minimized = false;
          }
          update();
        };
        await win.onResized(() => void check());
        await win.onFocusChanged(() => void check());
        await check();
      })
      .catch(() => {
        /* Tauri API yoksa sadece document olayları */
      });
  }

  return {
    isVisible: () => last,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}

/** Testler için elle kontrol edilen görünürlük */
export function createManualVisibility(initial = true): VisibilitySource & { set(v: boolean): void } {
  let v = initial;
  const ls = new Set<(v: boolean) => void>();
  return {
    isVisible: () => v,
    subscribe(cb) {
      ls.add(cb);
      return () => ls.delete(cb);
    },
    set(nv) {
      if (nv === v) return;
      v = nv;
      for (const l of ls) l(v);
    },
  };
}
