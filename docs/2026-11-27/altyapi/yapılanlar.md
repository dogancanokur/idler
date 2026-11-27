# Altyapı (Faz 1) — Yapılanlar

## Araçlar ve sürümler (package.json'da sabitlenmiş)
- vite 8.3.8, typescript 7.0.2 (strict), preact 11.2.0, @preact/preset-vite 2.10.6,
  pixi.js 8.23.0 (bağımlılık olarak eklendi, henüz kullanılmıyor — Faz 3), vitest 5.1.2,
  @tauri-apps/cli 2.12.6, @tauri-apps/api 2.12.5.
- Scriptler: `dev`, `build` (tsc --noEmit + vite build), `preview`, `test`, `test:watch`,
  `typecheck`, `tauri`, `icons`.
- `tsconfig.json`: strict, noUnusedLocals/Parameters, verbatimModuleSyntax, JSX = preact.
- `vite.config.ts`: preact eklentisi, port 5173 sabit (Tauri devUrl ile aynı), vitest ayarı (tests/**).
- `.gitignore`: node_modules, dist, src-tauri/target, src-tauri/gen/schemas vb.

## Tauri v2 kabuğu (`src-tauri/`)
- `Cargo.toml` (tauri 2, tauri-build 2, serde), `build.rs`, `src/main.rs` + `src/lib.rs` (standart v2 iskeleti).
- `tauri.conf.json`: productName/title "Idler", 1280×720, yeniden boyutlanabilir, ortalanmış;
  devUrl http://localhost:5173, frontendDist ../dist, beforeDev/BuildCommand npm scriptleri.
- `capabilities/default.json`: core:default + window is-minimized/is-visible/is-focused izinleri
  (görünürlük kontrolü için).
- İkonlar: `scripts/gen-icon.mjs` bağımlılıksız 1024px yer tutucu PNG üretir (izometrik altın karo),
  `tauri icon` ile 32/128/256px PNG, .ico, .icns ve Windows Store logoları üretildi.
- Konteynerde `apt-get install libwebkit2gtk-4.1-dev ...` başarılı oldu; **`cargo check` geçti** (~1 dk).
  `tauri dev/build` (gerçek pencere) konteynerde denenmedi.

## Platform katmanı (`src/platform/`)
- `time.ts`: `Clock` arayüzü, `systemClock`, testler için `createManualClock`.
- `storage.ts`: `KeyValueStorage`; localStorage (try/catch korumalı) ve bellek içi uygulama.
- `visibility.ts`: `VisibilitySource` — `document.visibilitychange` + Tauri'de pencere küçültme
  (`onResized`/`onFocusChanged` sonrası `isMinimized()`); Tauri API dinamik import ile yüklenir,
  web build'i Tauri olmadan çalışır. Odak kaybı görünmezlik sayılmaz (ikinci ekran senaryosu).

## Oyun döngüsü (`src/app/GameController.ts`, `src/main.ts`)
- Görünürken: `setInterval(100 ms)` sabit adım sim (duvar saati biriktiricili) + `setInterval(60 sn)` autosave.
- Gizlenince: iki interval da temizlenir, kayıt yapılır, kayıtlı renderer hook'ları (`addLoopHook`) durdurulur.
  Arka planda **hiçbir zamanlayıcı çalışmaz**.
- Görünür olunca: `catchUp(şimdi - lastActiveAt)` tek seferde; 60 sn'den uzunsa özet popup'ı.
- Ön planda 5 sn'den büyük gecikme (uyku vb.) da catch-up ile kapatılır.
- Açılışta: kayıt yüklenir, offline süre (en fazla 8 sa) simüle edilir, `pendingSummary` üretilir.
  Bozuk kayıt `idler.save.v1.corrupt` anahtarına yedeklenir, yeni oyun başlar.
- `beforeunload` ve `pagehide`'da da kaydedilir.
- UI bildirimi en fazla 250 ms'de bir (≈4/sn); oyuncu eylemlerinde hemen.
- Dev modda `window.__idler = { controller, ticks, running }` (test/debug için).

## Debug UI (`src/ui/DebugApp.tsx`, `debug.css`)
- Kahraman (HP/XP çubukları, statlar, +1 stat butonları, türetilmiş değerler), dungeon seçimi
  (kilit durumu, zorluk seçimi, Gir / Geri çekil / Otomatik tekrar gir), aktif dalga ve düşman HP'leri,
  taşınan loot, ekipman slotları (Çıkar), envanter (Tak / Sat / Sıradanları sat), olay günlüğü,
  offline özet popup'ı, Kaydet / Sıfırla. Koyu tema, düz CSS.

## Doğrulama
- `npm run build`, `npx tsc --noEmit`, `npm test` (76 test) geçiyor.
- Playwright (chromium) ile dev sunucusunda: UI render oluyor, "Gir" sonrası ~13 sn'de dalga 1→4
  ilerledi. `visibilitychange→hidden` sonrası 3 sn boyunca tick sayısı değişmedi (141→141),
  `running=false`, kayıt yazıldı; tekrar görünür olunca 3041 ms catch-up yapıldı ve döngü devam etti.
- Kaydı 3 saat geriye alıp yeniden yüklemede "Sen yokken (3sa 00dk)" özeti gösterildi
  (7.92K altın, +11 seviye, 789 dalga, 53 boss, 30 ölüm), konsol hatası yok.
