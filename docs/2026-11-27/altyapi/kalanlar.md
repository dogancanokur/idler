# Altyapı (Faz 1) — Kalanlar

- [ ] `npm run tauri dev` / `tauri build` gerçek masaüstünde denenmeli (konteynerde sadece `cargo check` geçti).
- [ ] Windows'ta (WebView2) pencere küçültülünce `visibilitychange` gelip gelmediği ve `isMinimized` yolunun
      doğru çalıştığı doğrulanmalı; macOS'ta da aynı.
- [ ] Gerçek CPU ölçümü: arka planda ~%0, ön planda <%5 (Faz 3 renderer eklenince ölçülmeli).
- [ ] Renderer (Faz 3): `controller.addLoopHook({start, stop})` ile PixiJS ticker'ı bağlanacak, max 30 FPS.
- [ ] Tauri `beforeunload` her platformda tetiklenmeyebilir; gerekirse Rust tarafında `CloseRequested`
      olayında JS'e kaydet komutu gönderilmeli.
- [ ] Kayıt: localStorage tek slot. İleride Tauri'de dosya tabanlı kayıt / yedek (opsiyonel).
- [ ] CSP şu an `null`; yayın öncesi sıkılaştırılmalı.
- [ ] Gerçek uygulama ikonu (Codex asset'leri gelince) — şu an yer tutucu.
- [ ] ESLint/Prettier yapılandırması yok.
- [ ] CI (GitHub Actions: test + build) yok.
