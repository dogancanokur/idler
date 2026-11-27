# İzometrik Sahne + Oyun Arayüzü (Faz 3) — Yapılanlar

## Özet
- PixiJS 8 izometrik dungeon sahnesi (2:1, 64x32 karo, 10x10 oda, iki katlı arka duvarlar, tema başına 5 prop,
  ışık titremesi, ortam parçacıkları, vinyet). Kahraman solda, dalga düşmanları sağda; iso y'ye göre derinlik sıralama.
- Asset hattı: `public/assets/manifest.json` (otomatik üretilir) + `AssetRegistry`. Manifest'te olan sprite sheet /
  karo / prop / UI görseli kullanılır, olmayan için yer tutucu çizilir. **404 isteği hiç yapılmaz.**
- Gerçek asset'ler bağlı: kahraman sheet'i, Mahzen düşmanları (`fare`, `iskelet`, `iskelet_boss`), Mahzen zemin/duvar/prop'ları,
  UI (panel/düğme/nadirlik/bar 9-slice) ve mevcut eşya/hammadde/altın ikonları. Diğer temalar ve düşmanlar yer tutucu.
- Savaş animasyonu EventBus olaylarıyla: giriş yürüyüşü, saldırı (atılma + sheet `attack`), vuruş anına (hitFrame) bağlı
  hasar sayısı, vuruş parlaması, ölüm (sheet `death` / yer tutucuda devrilme+solma), loot parıltısı (nadirlik renginde,
  Nadir+ için ışık sütunu), altın yazısı, seviye atlama efekti, "Zorluk N temizlendi", "N eşya güvende", boss uyarısı.
  Kahraman ölünce ceset kalır, düşmanlar solar, DOM'da "Kahraman yere düştü — köye dönüyor / iyileşiyor" ekranı + sayaç.
- Yeni Preact arayüzü (orta çağ koyu tema), `?debug=1` ile eski DebugApp.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `src/render/sheet.ts` | Sheet JSON doğrulama (`parseSheetMeta`), kare dikdörtgeni, `frameAt`, `hitTimeMs`, yön çözümleme (2 yönlü düşmanda NE→SE vb., eksik yönde aynalama). Saf, testli. |
| `src/render/iso.ts` | ızgara↔ekran, `depthKey` (ekran y baskın, sonra katman, sonra x), deterministik oda yerleşimi, kahraman/düşman yerleri, `roomBounds`. Saf, testli. |
| `src/render/manifest.ts` | `AssetManifest`, `parseManifest`, `loadManifest` (404 / HTML SPA fallback / bozuk JSON / ağ hatası → boş), `sharedManifest`. Saf, testli. |
| `src/render/themes.ts` | 5 tema (renkler, prop listesi, ışık rengi), core id → asset id eşlemeleri (tema, düşman, eşya ikonu, hammadde ikonu), yer tutucu görünüm parametreleri. |
| `src/render/placeholder.ts` | Pixi `GraphicsContext` yer tutucuları (önbellekli, örnekler paylaşır): zemin 3 varyant, duvar küpü, 23 prop türü, 5 gövde tipi (biped/quad/ghost/robed/dragon), silahlar, boss tacı, efekt şekilleri. |
| `src/render/AssetRegistry.ts` | Manifest'e göre sheet/görsel yükleme, sheet'i kare dokularına bölme (yüklemede bir kez), boyut doğrulama. |
| `src/render/UnitView.ts` | Birim: sheet veya yer tutucu, yürüme ara değerleme, atılma, parlama, ölüm/solma, HP çubuğu (Sprite ölçek; tahsis yok). |
| `src/render/Effects.ts` | Havuzlu efektler: BitmapText hasar/yazı (28), kıvılcım (64), halka, kılıç izi, loot mücevheri, ışık sütunu. |
| `src/render/IsoScene.ts` | Pixi Application, oda kurulumu, olay işleme, darbe kuyruğu (vuruş anına gecikmeli), kamera, loop hook. |
| `src/ui/GameApp.tsx` | Yerleşim: üst çubuk, sol kahraman, orta sahne + HUD + ölüm/köy kartları, sağ sekmeler, tooltip, offline özeti. |
| `src/ui/HeroPanel.tsx`, `Tabs.tsx`, `widgets.tsx`, `icons.tsx` | Kahraman/ekipman, Envanter/Dungeon/Olaylar/Köy sekmeleri, eşya hücresi + tooltip, SVG yedek ikonlar. |
| `src/ui/itemCompare.ts` | Takılıya göre stat farkları (türetilmiş statlar üzerinden). Testli. |
| `src/ui/eventLog.ts` | EventBus → Türkçe olay günlüğü (80'lik tampon). Testli. |
| `src/ui/uiSkin.ts` | UI asset grupları manifest'te tam varsa CSS sınıfı + `--img-*` değişkenleri. Testli. |
| `src/ui/game.css` | Tema; asset varsa `border-image` 9-slice (panel 12px, panel_ic 6px, düğme 8px), nadirlik çerçeveleri, bar dolguları. |
| `scripts/gen-asset-manifest.mjs` | `public/assets/**` (png/json/webp) → `public/assets/manifest.json`. |
| `vite.config.ts` | Dev'de `public/assets` değişince manifest'i yeniden üretip sayfayı yenileyen eklenti; `base: './'` (Tauri). |
| `src/main.ts` | `?debug=1` → DebugApp, yoksa GameApp; ikisi de dinamik import (debug Pixi indirmez). |
| `tests/render.test.ts`, `tests/ui-logic.test.ts` | 23 yeni test (toplam 99). |

## Kararlar
- **Olay güdümlü animasyon:** `bus.on` dinleyicisi sim tick'i içinde senkron çağrılır; yalnızca görsel durumu (hedef konum,
  animasyon, havuzdan efekt) değiştirir. Vuruş görseli saldıranın `hitFrame` anına (sheet: 2/12 sn; yer tutucu: 110 ms)
  ertelenir; `kill` son vuruştan sonra uygulanır. HP çubukları olaylardan + controller bildirimiyle (≤4/sn) durumdan hizalanır
  (dinlenmedeki regen gibi olaysız değişimler için). Simülasyon otoriter; sahne hiçbir şey yazmaz.
- **Görünürlük:** sahne `controller.addLoopHook` ile bağlı; gizlenince `app.ticker.stop()` (hiç kare yok). Görünür olunca
  `resync()` durumdan yeniden kurar (catch-up olay üretmediği için). `autoStart:false`, `sharedTicker:false`, `maxFPS = 30`.
- **Çözünürlük:** `autoDensity` + `resolution = min(2, devicePixelRatio)`; boyut `ResizeObserver` → `queueResize`.
- **Tahsis:** kare döngüsü obje oluşturmaz (efekt havuzları, sabit `Point` geçicileri, HP çubuğu yalnızca değişince
  ölçeklenir). Birim nesneleri dalga başına oluşturulur (olay güdümlü, saniyede değil).
- **Derinlik:** zemin ayrı katmanda (sıralanmaz); duvar/prop/birim tek `sortableChildren` kapta `depthKey` ile.
- **Kamera:** odayı sığdıran ölçek ×1.3, savaş alanı ortalı (ön köşeler biraz kırpılabilir) → birimler okunaklı.
- **Yer tutucular** codex kurallarına yakın: #1B1626 dış hat, sol-üst ışık, 3 ton; her düşman farklı renk/şekil, boss'lar
  büyük + taç + parlayan göz; bakış yönü göz/silah konumuyla belli, SW için yatay aynalama.
- **UI:** bildirim ≤4/sn (mevcut controller); tooltip global tek örnek; tıklama = tak / çıkar, Shift+tık veya köşedeki
  "Sat" = sat; "takılıdan iyi" yeşil ok. 960 px altında sol panel gizlenir, "Kahraman" sekmesi çıkar. 1024x640 çalışıyor.
- **Hata yönetimi:** manifest yoksa sessizce yer tutucu. Manifest'te olup bozuk/uyumsuz sheet → tek `console.warn`, yer tutucu.
- Core id'leri İngilizce, asset id'leri Türkçe: eşleme `themes.ts`'te. `necromancer` (normal) ve `lich` (boss) ikisi de
  `nekromant` sheet'ini kullanır (normalde 0.7 ölçek). `mace` → `uzun_kilic`, `rubyAmulet` → `tilsim_kolye` (codex listesinde gürz/yakut yok).

## Asset'ler nasıl takılıyor
1. Dosyayı `public/assets/<kategori>/<id>.png` (+ animasyonlu birimde `<id>.json`) olarak koy.
2. `npm run dev` / `npm run build` öncesi manifest üretilir (`predev`/`prebuild`); dev açıkken eklenen dosya da algılanır
   (manifest yenilenir + sayfa yeniden yüklenir). Elle: `npm run assets`.
3. Kod id'ye göre arar: kahraman `kahraman/kahraman`, düşman `dusman/<ENEMY_VISUALS[id].assetId>`,
   zemin `zemin/<tema>_zemin_{1..3}`, duvar `zemin/<tema>_duvar_{1..3}` (anchor 32,48), prop `zemin/<prop id>` (anchor 32,48),
   ikon `ikon/<ICON_BY_BASE[baseId]>`, UI `ui/<id>` (grup tamamen varsa).

## Doğrulama
- `npx tsc --noEmit`, `npm test` (99 test), `npm run build` geçiyor.
- Playwright (chromium, swiftshader WebGL, deviceScaleFactor 2): Mahzen savaşı (gerçek sprite'lar), boss, envanter + tooltip,
  dungeon sekmesi (Mağara yer tutucuları), Mezarlık/Kale/Ejderha İni temaları, ölüm/iyileşme ekranı, 1024x640, 900x620
  (dar düzen), offline özeti ekran görüntüleri alındı. Konsol hatası ve 4xx yanıt yok (dev ve `vite preview`).
- Ticker: gizleyince kare sayacı 114→114 (2.5 sn), sim tick'leri de durdu; görünür olunca 123'e çıkıp devam etti.
- `?debug=1` DebugApp'i açıyor (canvas yok).
