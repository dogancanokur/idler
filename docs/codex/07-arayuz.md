# 07 - Arayüz (UI) Elemanları

Önce `00-genel-kurallar.md` uygula. Tüm dosyalar tek PNG, şeffaf arka plan, yazı/rakam YOK. Çıktı klasörü: `public/assets/ui/`.
UI tarzı: koyu mor-gri taş/deri panel (`#3A2E3F`, `#5A4A52`), altın (`#E2B94A`) ince süs çizgileri; orta çağ hissi ama sade ve okunaklı. Dış hat `#1B1626`.
Izometrik değil, **düz önden** görünüm.

## 1. Panel çerçevesi (9-slice)

Oyun bu görselleri 9-slice (9-dilim) ile gerdirecek. Köşeler sabit kalır, kenarlar tek yönde, orta alan her iki yönde uzar.

| id | açıklama | boyut | 9-slice marjinleri (sol, üst, sağ, alt) |
|---|---|---|---|
| `panel_cerceve` | Ana panel: koyu mor-gri dolgu (`#3A2E3F`), 2 px altın iç çizgi, köşelerde küçük süs perçinleri. Orta alan düz renk/çok hafif doku (gerdirilince bozulmayacak, desen yok). | 48x48 | **12, 12, 12, 12** |
| `panel_ic` | Alt panel / liste arka planı: daha koyu (`#2A2330`), ince tas_koyu çerçeve, süssüz. | 32x32 | **6, 6, 6, 6** |

Kural: köşe bölgeleri (12x12 / 6x6) süsü içerir; kenar şeritleri (köşeler arası 1 px dilimi) tek renk/yinelenebilir olmalı, orta alan düz.

## 2. Düğmeler (9-slice, 4 durum)

Hepsi **64x32**, 9-slice marjin **8, 8, 8, 8**. Metin yok (oyun metni üstüne yazar). Kenar ve köşeler tüm durumlarda aynı geometri.

| id | durum | görünüm |
|---|---|---|
| `btn_normal` | normal | Koyu mavi-gri dolgu üstte hafif ışık, altın ince çerçeve |
| `btn_hover` | üzerine gelince | Normalden daha açık dolgu, altın çerçeve parlak |
| `btn_pressed` | basılı | Normalden daha koyu, içe gömük (gölge üstte), 1 px aşağı kaymış hissi |
| `btn_disabled` | devre dışı | Gri-soluk (`#5A4A52`), çerçeve soluk gri, parlaklık yok |

## 3. Nadirlik kenarlıkları (eşya ikonu çerçevesi)

Eşya ikonunun (48x48) arkasına/üstüne konan **48x48** kenarlık. İç alan **şeffaf** (ikon görünsün), yalnızca kenar ve köşeler çizili; kenarlık kalınlığı 3 px, hafif iç gölge, köşeler hafif yuvarlak.

| id | nadirlik | renk | hex |
|---|---|---|---|
| `nadirlik_siradan` | Sıradan | gri | `#9AA0A6` |
| `nadirlik_kaliteli` | Kaliteli | yeşil | `#4CAF50` |
| `nadirlik_nadir` | Nadir | mavi | `#3F7FD6` |
| `nadirlik_destansi` | Destansı | mor | `#9B5DE5` |
| `nadirlik_efsanevi` | Efsanevi | turuncu | `#F28C28` |

Ek: aynı boyutta `slot_bos` (boş ekipman slotu): 48x48, koyu `#2A2330` yarı saydam iç, ince kesik gri çerçeve (nadirlik rengi yok).
(Kenarlık rengi, eşya ikonlarının kendisinde değil burada gösterilir; bkz. `06-esya-ikonlari.md`.)

## 4. HP / XP barı parçaları

Bar = arka plan (zemin) + dolgu. Oyun dolguyu yatay keserek (genişlik oranıyla) çizer.

| id | açıklama | boyut | 9-slice |
|---|---|---|---|
| `bar_zemin` | Bar kabı: koyu iç (`#1B1626`), açık ince çerçeve, yuvarlak uçlar | 96x14 | **5, 5, 5, 5** |
| `bar_hp_dolgu` | HP dolgusu: kırmızı (`#B23A33`) üstte açık ton, altta koyu ton; yuvarlak uçsuz düz dikdörtgen | 88x8 | yatay **3, 0, 3, 0** |
| `bar_xp_dolgu` | XP dolgusu: mor-mavi (`#6B4A9C` / `#3C5A8C` karışımı), aynı biçim | 88x8 | yatay **3, 0, 3, 0** |
| `bar_iyilesme_dolgu` | İyileşme/yeşil dolgu (kahraman iyileşirken, Şifahane süresi): yeşil (`#5C8F3E`), aynı biçim | 88x8 | yatay **3, 0, 3, 0** |

Dolgu görselleri, `bar_zemin` iç boşluğuna (4 px içeride) oturacak şekilde tasarlanır: dolgu x=4,y=3 noktasına yerleşir.

## 5. Stat ikonları (24x24)

| id | stat | görünüm |
|---|---|---|
| `stat_str` | STR (Güç) | Kaslı yumruk veya çapraz kılıç, kırmızı vurgu |
| `stat_agi` | AGI (Çeviklik) | Kanatlı çizme veya ok, yeşil vurgu |
| `stat_vit` | VIT (Dayanıklılık) | Kalp / kalkan, kırmızı-altın vurgu |
| `stat_int` | INT (Zeka) | Açık kitap veya büyü küresi/yıldız, mavi-mor vurgu (kitapta yazı yok) |

## 6. Küçük simgeler (24x24)

| id | kullanım | görünüm |
|---|---|---|
| `ikon_ayarlar` | Ayarlar | Dişli |
| `ikon_kilic` | Savaş / dungeon seçimi | Çapraz iki kılıç |
| `ikon_ev` | Köy | Küçük ev |
| `ikon_kafatasi` | Ölüm / yaralı | Kafatası |
| `ikon_saat` | Süre / offline / iyileşme | Kum saati veya saat |

## 7. Dosya listesi

| grup | dosyalar | adet |
|---|---|---|
| Panel | `panel_cerceve`, `panel_ic` | 2 |
| Düğme | `btn_normal`, `btn_hover`, `btn_pressed`, `btn_disabled` | 4 |
| Nadirlik | `nadirlik_siradan`, `nadirlik_kaliteli`, `nadirlik_nadir`, `nadirlik_destansi`, `nadirlik_efsanevi`, `slot_bos` | 6 |
| Bar | `bar_zemin`, `bar_hp_dolgu`, `bar_xp_dolgu`, `bar_iyilesme_dolgu` | 4 |
| Stat | `stat_str`, `stat_agi`, `stat_vit`, `stat_int` | 4 |
| Küçük simge | `ikon_ayarlar`, `ikon_kilic`, `ikon_ev`, `ikon_kafatasi`, `ikon_saat` | 5 |

Toplam: **25 PNG**. Yol: `public/assets/ui/<id>.png`.

## 8. Öncelik

P2 (kahraman + mahzen + köy temelinden sonra): `panel_cerceve`, `panel_ic`, `btn_*`, `bar_*`, `nadirlik_*`, `slot_bos`. Sonra stat ve küçük simgeler.
