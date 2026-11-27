# Idler

2D izometrik, orta çağ temalı idle / autobattler RPG. Masaüstü (Tauri v2) + tarayıcı.
Tasarım dokümanı: [`docs/2026-11-27/tasarim/oyun-tasarimi.md`](docs/2026-11-27/tasarim/oyun-tasarimi.md)

## Gereksinimler

- Node.js 20.19+ (22 önerilir) ve npm
- Masaüstü build için Rust + Tauri ön koşulları: https://v2.tauri.app/start/prerequisites/
  (Linux'ta `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `librsvg2-dev` vb.)

## Çalıştırma

```bash
npm install          # bağımlılıklar
npm run dev          # tarayıcıda geliştirme: http://localhost:5173 (önce asset manifest'i üretilir)
npm run assets       # public/assets/manifest.json'u elle yeniden üret
npm test             # Vitest testleri
npm run typecheck    # tsc --noEmit
npm run build        # üretim build'i (dist/)
npm run tauri dev    # masaüstü penceresinde geliştirme (Tauri)
npm run tauri build  # masaüstü paket (src-tauri/target/release/bundle)
```

## Klasör yapısı

```
src/core/      saf, deterministik oyun mantığı (DOM/PixiJS bilmez) + data/
src/app/       GameController: oyun döngüsü, görünürlük, kayıt, catch-up
src/platform/  saat, localStorage, görünürlük (document + Tauri pencere olayları)
src/ui/        Preact arayüz (oyun arayüzü; eski debug paneli: ?debug=1)
src/render/    PixiJS izometrik sahne + asset yükleyici (yer tutucu yedekli)
public/assets/ oyun görselleri (docs/codex), manifest.json otomatik üretilir
src-tauri/     Tauri v2 kabuğu
tests/         Vitest testleri
docs/          tasarım ve ilerleme notları
```

İkonları yeniden üretmek için: `npm run icons`.
