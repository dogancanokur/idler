# Idler — Oyun Tasarım Dokümanı (GDD)

Bu doküman oyunun tek doğruluk kaynağıdır. Kod ve asset istekleri buna göre yapılır.
Değişiklik olursa önce burası güncellenir.

## 1. Özet

- **Tür:** Idle / autobattler RPG + köy kurma
- **Tema:** Orta çağ fantastik
- **Görünüm:** 2D izometrik
- **Platform:** Masaüstü (Tauri). Aynı kod tarayıcıda da çalışır (geliştirme ve test için).
- **Ana hedef:** Arka planda açık bırakıldığında neredeyse hiç kaynak tüketmemek.

## 2. Temel Döngü

```
Dungeon'a gir → kahraman (ve yoldaşlar) otomatik savaşır → altın + XP + ekipman + hammadde
      ↑                                                                 ↓
Daha derin / zor dungeon  ←  kahraman güçlenir  ←  köyde bina kur / geliştir, ekipman al/güçlendir, seviye puanı dağıt
```

Oyuncunun yaptığı kararlar (otomatik **değil**, oyuncu seçer):
- Hangi dungeon'a gidileceği
- Ekipman takma / çıkarma / satma / güçlendirme
- Seviye atlayınca stat puanı dağıtma
- Bina kurma ve geliştirme
- Yoldaş işe alma, partiye ekleme
- Prestige zamanı

Savaşın kendisi otomatiktir.

## 3. Kahraman

### 3.1 Statlar
| Stat | Kısaltma | Etkisi |
|---|---|---|
| Güç | STR | +2 fiziksel hasar / puan |
| Çeviklik | AGI | +%1 saldırı hızı, +%0.5 kritik şansı / puan |
| Dayanıklılık | VIT | +10 max HP / puan |
| Zeka | INT | +%1 yetenek hasarı, +%1 XP kazancı / puan |

Türetilmiş değerler: `maxHp, attack, attackSpeed (saldırı/sn), armor, critChance, critMult (varsayılan 1.5)`.

- Başlangıç: tüm statlar 5, seviye 1.
- Her seviyede **3 stat puanı**, oyuncu dağıtır.
- XP eğrisi: `xpToNext(level) = floor(50 * level^1.6)`.
- Kahraman ana karakterdir; kalıcı olarak ölmez (bkz. 6).

### 3.2 Ekipman slotları
`silah, kask, zırh, eldiven, çizme, yüzük, kolye` (7 slot)

## 4. Savaş (Autobattle)

- Zaman tabanlı, sabit adımlı simülasyon. Her birim `attackSpeed`'ine göre saldırır.
- Hasar: `hasar = max(1, saldırı * rastgele(0.9..1.1) - zırh * 0.5)`, kritik varsa `* critMult`.
- Hedef seçimi: düşmanlar en öndeki parti üyesine, parti en düşük HP'li düşmana saldırır (basit kural, sonra geliştirilebilir).
- Dungeon bir **dalga** dizisidir: her dalga 1-4 düşman. N dalga sonra boss. Boss yenilince dungeon "temizlenir", **zorluk seviyesi** +1 ile tekrar başlar (sonsuz ölçekleme).
- Düşman ölçeklemesi: `hp, attack *= 1.15 ^ (zorluk - 1)`.
- Savaşlar arası kahraman yavaşça iyileşir (`max HP'nin %2'si/sn`).
- Simülasyon **deterministik**tir (seed'li RNG). Böylece offline hesaplama ön plandaki ile aynı sonucu verir ve test edilebilir.

## 5. Dungeon'lar

| # | Ad | Kilit | Düşmanlar | Özel düşüş |
|---|---|---|---|---|
| 1 | Terk Edilmiş Mahzen | Başlangıç | Fare, iskelet | Kemik |
| 2 | Goblin Mağarası | Mahzen zorluk 3 | Goblin, goblin okçu, kurt | Demir cevheri |
| 3 | Lanetli Mezarlık | Mağara zorluk 3 | Zombi, hayalet, nekromant | Ruh özü |
| 4 | Haydut Kalesi | Mezarlık zorluk 3 | Haydut, şövalye, arbaletçi | Çelik |
| 5 | Ejderha İni | Kale zorluk 3 | Ejderha yavrusu, kobold, ejderha (boss) | Ejderha pulu |

Her dungeon: 9 normal dalga + 1 boss dalgası.

## 6. Ölüm Kuralları

### Ana kahraman
- HP 0 olunca dungeon koşusu biter.
- O koşuda toplanan **taşınan loot kaybolur** (henüz köye aktarılmamış ekipman ve hammadde). Altın ve XP korunur.
- Kahraman köye döner, **iyileşme süresi** bekler: `30 sn + 5 sn * seviye` (Şifahane binası kısaltır).
- Süre bitince oyuncu tekrar dungeon seçer (veya "otomatik tekrar gir" ayarı açıksa son dungeon'a döner).

### Taşınan loot ve güvenli aktarma
- Her temizlenen boss ve her 3 dalgada bir loot otomatik köye aktarılır (güvenceye alınır). Ölünce sadece aktarılmamış kısım kaybolur.

### Yoldaşlar
- **Köyde Şifahane (doktor) yoksa:** ölen yoldaş kalıcı olarak ölür.
- **Şifahane varsa:** yoldaş "yaralı" olur, `60 sn * yoldaş seviyesi` sonra döner (Şifahane seviyesi kısaltır).
  Her yoldaşın **2 kurtarılma hakkı** vardır. Hak bitince bir sonraki ölüm kalıcıdır.
- Yaralı yoldaş partide yer tutmaz, beklerken yerine başkası konabilir.

## 7. Loot

### 7.1 Nadirlik
| Nadirlik | Renk | Rastgele özellik sayısı | Düşme ağırlığı |
|---|---|---|---|
| Sıradan | Gri | 0 | 60 |
| Kaliteli | Yeşil | 1 | 25 |
| Nadir | Mavi | 2 | 10 |
| Destansı | Mor | 3 | 4 |
| Efsanevi | Turuncu | 4 | 1 |

Zorluk seviyesi yükseldikçe ağırlıklar üst nadirliğe kayar.

### 7.2 Eşya yapısı
- `taban tip` (ör. Kısa Kılıç, Deri Zırh) → taban stat (saldırı / zırh)
- `eşya seviyesi` = dungeon temel seviyesi + zorluk
- `rastgele özellikler (affix)`: +STR, +AGI, +VIT, +INT, +%saldırı hızı, +%kritik, +max HP, +zırh, +%altın bulma, +%XP
- Satış değeri altın. Demirci'de güçlendirme (+1..+10) altın + hammadde ister.

### 7.3 Hammaddeler
`odun, taş, kemik, demir cevheri, ruh özü, çelik, ejderha pulu`
Odun ve taş köydeki binalardan pasif gelir, diğerleri dungeon'lardan düşer.

## 8. Köy

İzometrik harita üzerinde sabit yerleşim noktaları (slot) var. Oyuncu boş bir slota bina kurar.
İlk sürümde serbest yerleşim yok, slot tabanlı.

| Bina | Etki | Kilit |
|---|---|---|
| Belediye Binası | Diğer binaların max seviyesini belirler | Başlangıç |
| Oduncu | Pasif odun üretimi | Başlangıç |
| Taş Ocağı | Pasif taş üretimi | Belediye 2 |
| Demirci | Ekipman güçlendirme, satın alınabilir ekipman | Belediye 2 |
| Şifahane | Kahraman iyileşme süresi azalır, yoldaş kurtarma | Belediye 3 |
| Kışla | Yoldaş işe alma, parti kapasitesi (1 → 3) | Belediye 3 |
| Simyacı | İksir (savaşta otomatik içilen HP iksiri) | Belediye 4 |
| Hazine | Altın kazancı +%, offline süre limiti artar | Belediye 4 |

Bina maliyeti: `taban * 1.6 ^ seviye` (altın + hammadde karışık).

## 9. Yoldaşlar

- Kışla kurulunca açılır.
- Sınıflar: **Savaşçı** (tank, yüksek HP), **Okçu** (yüksek hasar, düşük HP), **Rahip** (partiyi iyileştirir).
- Yoldaşlar kahramanla aynı XP'yi paylaşır (%50 oranında), kendi seviyeleri var.
- Yoldaşların ekipmanı yok (ilk sürüm), statları seviye ile otomatik artar. Kışla seviyesi bonus verir.

## 10. Prestige: "Krallığa Göç"

- Kilit: Ejderha İni ilk kez temizlenince (veya kahraman seviye 50).
- Sıfırlananlar: köy, kahraman seviyesi, ekipman, hammadde, altın, yoldaşlar.
- Korunanlar: **Şan puanı**, açılan başarımlar, ayarlar.
- Şan puanı: `floor(sqrt(toplam kazanılan altın / 10000))`.
- Şan puanları kalıcı bir yetenek ağacına harcanır (+%altın, +%XP, başlangıç binası, ekstra stat puanı vb.).

## 11. Offline / Arka Plan İlerlemesi

- Oyun kapalıyken: açılınca geçen süre hesaplanır, simülasyon hızlı ileri sarılır.
- Limit: 8 saat (Hazine artırır).
- Açılışta özet ekranı: "Sen yokken: X altın, Y XP, Z eşya, W dalga temizlendi".
- Pencere arkadayken / küçültülmüşken de aynı mantık geçerli (bkz. 12).

## 12. Performans Kuralları (zorunlu)

1. **Simülasyon (`src/core`) render'dan tamamen ayrı.** Saf TypeScript, DOM ve PixiJS bilmez.
2. **Pencere görünmezken render durur** (`document.visibilitychange` + Tauri pencere olayları). PixiJS ticker durdurulur.
3. **Görünmezken simülasyon döngüsü de durur.** Görünür olunca geçen süre tek seferde simüle edilir (catch-up). Arka planda hiçbir timer çalışmaz (sadece periyodik autosave, 60 sn).
4. Ön planda render en fazla **30 FPS**.
5. Simülasyon sabit adım: ön planda 100 ms (10 tick/sn). Catch-up sırasında daha büyük adım (1 sn) kullanılabilir.
6. UI (menüler, paneller) DOM ile yapılır (Preact), PixiJS sadece izometrik sahneyi çizer. UI sadece değişince güncellenir, her karede değil.
7. Hedef: arka planda ~%0 CPU, ön planda tek çekirdeğin %5'inin altı.

## 13. Teknik Mimari

```
src/
  core/          # saf oyun mantığı, deterministik, test edilir
    state.ts     # GameState tipi, yeni oyun
    rng.ts       # seed'li RNG
    hero.ts      # statlar, XP, seviye
    combat.ts    # savaş simülasyonu
    dungeon.ts   # dungeon/dalga/zorluk
    loot.ts      # eşya üretimi
    village.ts   # binalar, pasif üretim
    companions.ts
    prestige.ts
    sim.ts       # step(state, dt), catchUp(state, elapsedMs)
    save.ts      # serialize / deserialize, sürüm geçişleri
    data/        # dungeon, düşman, eşya, bina tanımları (JSON/TS)
  render/        # PixiJS izometrik sahne (dungeon + köy)
  ui/            # Preact paneller
  platform/      # web / Tauri soyutlaması (kayıt, pencere olayları)
src-tauri/       # Tauri v2 kabuğu
```

- Paket yöneticisi: npm. Test: Vitest. Build: Vite.
- Kayıt: `localStorage` (web ve Tauri webview'ında çalışır), sürüm alanı + migration.
- Büyük sayılar: ilk sürümde `number` yeterli (1e300'e kadar). Gösterim: `1.23K, 4.5M, 7.8B, ...`.

## 14. Görsel Stil

- İzometrik 2:1, zemin karosu **64×32 px**.
- Karakter sprite'ları **64×64 px** kare, ayak noktası karenin alt-ortası.
- 4 yön yeter (KD, KB, GD, GB), aynalama ile 2 yön çizilebilir.
- Pixel art değil, temiz, hafif dolgu boyalı 2D (istersen pixel art'a çevrilebilir).
- Asset istekleri `docs/codex/*.md` altında, Codex (GPT) tarafından üretilecek.
- Asset gelene kadar oyun **yer tutucu şekillerle** (renkli izometrik kutular) çalışır.

## 15. Sürüm Planı

1. **Altyapı:** Tauri + Vite + TS + PixiJS + Preact iskeleti, oyun döngüsü, görünürlük duraklatma, kayıt.
2. **Çekirdek RPG:** kahraman, statlar, savaş, Mahzen dungeon'ı, loot, envanter, ekipman.
3. **İzometrik sahne:** dungeon görünümü, yer tutucu sprite'lar, savaş animasyonu.
4. **Köy:** binalar, pasif üretim, köy haritası.
5. **Ölüm kuralları ve offline ilerleme özeti.**
6. **Yoldaşlar.**
7. **Tüm dungeon'lar + denge.**
8. **Prestige.**
9. **Asset entegrasyonu, ses, Steam hazırlığı.**
