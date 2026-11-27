# İzometrik Sahne + Oyun Arayüzü (Faz 3) — Kalanlar

## Ölçüm / performans
- [ ] Gerçek CPU ölçümü (Tauri penceresinde, GPU'lu makinede): hedef ön planda <%5. Konteynerde yalnızca yazılım
      WebGL (swiftshader) var; orada DPR 2'de ~5-7 FPS ölçüldü (anlamlı değil).
- [ ] İsteğe bağlı: savaş yokken (köyde / iyileşirken) `maxFPS`'i 10-15'e düşürmek; statik odayı `cacheAsTexture` ile önbelleklemek.
- [ ] Ticker durdurma testi otomatik değil (Playwright betiği elle çalıştırıldı); CI'ya e2e eklenebilir.

## Görsel
- [ ] Diğer temaların (magara, mezarlik, kale, ejderha_ini) karo/prop'ları ve düşman sheet'leri gelince otomatik bağlanır; kontrol edilmeli.
- [ ] Ön kenarlarda oda "yüzeyde asılı" bitiyor; kenar kalınlığı / ön duvar parçaları eklenebilir.
- [ ] Mermi/büyü efekti yok (okçu, arbaletçi, nekromant, ejderha nefesi yakın dövüş gibi atılıyor).
- [ ] Boss adı etiketi sahnede yok (HUD'da "BOSS" etiketi var).
- [ ] Hasar sayıları kalabalık dalgalarda üst üste binebilir (havuz 28).
- [ ] Yer tutucu duvarların üst sırası hafif koyu tint ile ayrılıyor; gerçek duvar asset'lerinde iki kat dizilim de bu şekilde.
- [ ] Eksik ikonlar SVG slot glifiyle gösteriliyor (Gürz için `uzun_kilic` ikonu eşlendi; codex'te gürz yok — onaylatılmalı).

## Arayüz
- [ ] Köy sekmesi "Yakında" (Faz 4). Köy karoları manifest'te ama kullanılmıyor.
- [ ] Eşya kilitleme, toplu satışta onay, sürükle-bırak yok.
- [ ] Tooltip klavye/dokunmatik erişimi yok (yalnızca fare üzeri).
- [ ] Ayarlar menüsü (ses, FPS limiti, kayıt sıfırlama) yok; sıfırlama şimdilik `?debug=1` içinde.
- [ ] `?debug=1` yalnızca DEV'de `window.__idler` açar; build'de debug arayüzü erişilebilir ama test kancası yok.
- [ ] Çok uzun dungeon adları + küçük ekranda HUD tek satıra sığmayabilir (ellipsis var).

## Bilinen sorunlar
- Catch-up (gizliyken geçen süre) olay üretmediği için dönüşte sahne durumdan yeniden kurulur; o sırada süren animasyonlar atlanır (beklenen).
- `generateManifest` dev'de dosya eklenince tüm sayfayı yeniler (oyun durumu kayıttan geri gelir).
