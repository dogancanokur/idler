# 06 - Eşya, Hammadde ve Para İkonları

Önce `00-genel-kurallar.md` uygula. Tüm ikonlar tek PNG (JSON yok). Çıktı klasörü: `public/assets/ikon/`.

## Genel ikon kuralları

- Boyut: **48x48 px**, şeffaf arka plan. Nesne ortalı, kenarlardan en az 3 px boşluk.
- Bakış: izometrik değil, **üç-çeyrek / hafif üstten** düz ikon görünümü; nesne 45 derece sağ-yukarı doğru eğik (kılıç gibi uzun nesneler sol-alttan sağ-üste çapraz).
- Aynı stil: ince koyu dış hat `#1B1626`, 3 ton gölgelendirme, ışık sol-üstten, palet `00-genel-kurallar.md`.
- Küçük zemin gölgesi yok. Arka plan kutusu/çerçeve yok.
- **Nadirlik (sıradan/kaliteli/nadir/destansı/efsanevi) ikonda GÖSTERİLMEZ.** Nadirlik oyunda UI'daki renkli kenarlıkla gösterilir (bkz. `07-arayuz.md`, `nadirlik_*`). Bu yüzden her taban tip için **tek, nötr renkli** ikon üret (parlama, aura, renkli ışık efekti yok). Tüm ikonlar standart "sıradan" malzeme renginde olsun.
- Yazı/rakam yok.

## 1. Ekipman taban tipleri (7 slot x 3 = 21 ikon)

| slot | id | açıklama |
|---|---|---|
| silah | `kisa_kilic` | Kısa düz demir kılıç, deri sarılı kabza |
| silah | `uzun_kilic` | Uzun, iki elle tutulabilir demir kılıç, haç kabza |
| silah | `balta` | Tek elli savaş baltası, ahşap sap, demir kafa |
| kask | `deri_kask` | Deri başlık/kapüşon, metal perçinli |
| kask | `demir_kask` | Burun korumalı açık demir miğfer |
| kask | `celik_migfer` | Tam kapalı çelik miğfer, tüylü tepe (sade) |
| zirh | `deri_zirh` | Kahverengi deri göğüs zırhı, kayışlı |
| zirh | `zincir_zirh` | Zincir zırh gömlek |
| zirh | `plaka_zirh` | Çelik plaka göğüslük, omuzluklu |
| eldiven | `deri_eldiven` | Kahverengi deri eldiven |
| eldiven | `zincir_eldiven` | Zincir örgülü eldiven |
| eldiven | `plaka_eldiven` | Çelik plaka kollu eldiven (gauntlet) |
| cizme | `deri_cizme` | Kahverengi deri bot |
| cizme | `demir_cizme` | Demir kaplamalı, perçinli bot |
| cizme | `celik_cizme` | Çelik plaka kaplı yüksek bot |
| yuzuk | `bakir_yuzuk` | Sade bakır/kahverengi-turuncu halka yüzük |
| yuzuk | `gumus_yuzuk` | Gümüş yüzük, küçük mavi-gri taş |
| yuzuk | `altin_yuzuk` | Altın yüzük, küçük kırmızı taş |
| kolye | `kemik_kolye` | İpe dizili kemik/diş parçaları |
| kolye | `gumus_kolye` | İnce gümüş zincir, küçük damla kolye ucu |
| kolye | `tilsim_kolye` | Deri ipli, küçük altın çerçeveli taş tılsım |

(Nadirlik renkli taş/parıltı olarak yansıtılmamalı; yüzük taşları sadece sabit malzeme rengidir.)

## 2. Hammadde ikonları (7)

| id | açıklama |
|---|---|
| `odun` | 2-3 kesilmiş kütük/odun parçası, üst üste |
| `tas` | Gri kesilmiş taş blok / iki-üç taş parçası |
| `kemik` | Çapraz iki kemik (+ küçük kafatası parçası istenirse), kemik rengi |
| `demir_cevheri` | Kahverengi-gri kaya içinde turuncu-gri metal damarlı cevher parçası |
| `ruh_ozu` | Küçük şişe/küre içinde süzülen yeşil-mavi (`#7FD6A8`) ruh özü, hafif içten parıltı |
| `celik` | Parlak gümüş-mavi çelik külçe (1-2 külçe) |
| `ejderha_pulu` | Büyük, kırmızı-altın ejderha pulu, kenarı parlak |

## 3. Para, puan ve diğer (3)

| id | açıklama |
|---|---|
| `altin` | Küçük altın para yığını (3 madeni para, üst üste), hiçbirinde yazı yok |
| `san_puani` | Prestige "Şan puanı": altın-mor yıldız/taç şekilli küçük rozet (yazı yok) |
| `iksir` | Kırmızı HP iksiri: yuvarlak şişe, mantar kapak, kırmızı sıvı (`#B23A33`) |

## 4. Toplam ve dosya yolları

| grup | adet | örnek yol |
|---|---|---|
| Ekipman taban tipleri | 21 | `public/assets/ikon/kisa_kilic.png` |
| Hammadde | 7 | `public/assets/ikon/odun.png` |
| Para/puan/iksir | 3 | `public/assets/ikon/altin.png` |

Toplam: **31 PNG**, hepsi 48x48.

## 5. Öncelik

- P1: `kisa_kilic`, `deri_kask`, `deri_zirh`, `deri_eldiven`, `deri_cizme`, `bakir_yuzuk`, `kemik_kolye`, `kemik`, `odun`, `tas`, `altin`.
- P2: kalan taban tipleri, kalan hammaddeler, `iksir`, `san_puani`.
