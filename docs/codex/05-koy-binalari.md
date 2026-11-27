# 05 - Köy Zemini ve Binalar

Önce `00-genel-kurallar.md` uygula. Tüm dosyalar tek PNG (JSON yok). Çıktı klasörü: `public/assets/koy/`.

## 1. Köy zemin karoları

| id | açıklama | boyut | anchor |
|---|---|---|---|
| `cim_1` | Çimen, düz, sağlıklı yeşil (`#5C8F3E` ana, `#A3C45A` ışık lekeleri) | 64x32 | (32,16) |
| `cim_2` | Çimen + birkaç küçük çiçek/ot tutamı | 64x32 | (32,16) |
| `cim_3` | Çimen + küçük taşlar / hafif toprak lekesi | 64x32 | (32,16) |
| `yol_1` | Toprak patika (`#8B5A34`/`#C08A4E`), kenarları hafif çimenli; **tüm yönlerde** yan yana döşenebilsin (kenarlar çimen/toprak karışık, simetrik) | 64x32 | (32,16) |
| `yol_2` | Toprak patika varyantı (çakıl/iz detaylı), aynı kenar uyumu | 64x32 | (32,16) |

Kurallar: elmas geometri (üst (32,0), sağ (63,16), alt (32,31), sol (0,16)); çimen karolarının 3'ü birbiriyle ve `yol_*` ile dikişsiz döşenmeli. Karo kenarında koyu çerçeve çizgisi YOK.

## 2. Boş bina yuvası (slot) işareti

| id | açıklama | boyut | anchor |
|---|---|---|---|
| `slot_bos` | Boş bina yeri: 2x2 karoluk elmas alanda toprak zemin, etrafında kesik çizgili (yarı saydam kemik rengi) çerçeve ve ortada küçük "+" işareti (harf/rakam değil, sadece artı şekli), köşelerde dört küçük kazık. | 128x64 | (64,63) alt-orta |

Elmas: üst (64,0), sağ (127,32), alt (64,63), sol (0,32); elmas dışı şeffaf.

## 3. Binalar - genel kurallar

- Her bina **2x2 karo** yer kaplar: taban elması **128x64** (üst (64,64), sağ (127,96), alt (64,127), sol (0,96) tuval koordinatlarında).
- Tuval: **128x128 px**. Taban elması tuvalin **alt 64 satırında** (y=64..127). Bina, elmasın üstünden yukarı yükselir (tuvalin üstüne kadar 128 px'e çıkabilir; kırpılma olmasın).
- **Anchor: alt-orta (64,127)** (elmasın alt köşesi). Binanın ön köşesi bu noktada.
- Bina sadece SE ve SW yüzlerini gösterir (izometrik klasik görünüm); sol yüz orta ton, sağ yüz koyu ton, çatı en açık (ışık sol-üst).
- Tabanı çevreleyen küçük çimen/toprak ayak izi serbest ama elmas dışına taşmasın; zemin dokusu (büyük çimen karosu) ÇİZME, arka plan şeffaf.
- Yazı/tabela yazısı YOK (ikonlu tabela serbest: örn. örs, şişe, kılıç silüeti).

## 4. Görsel gelişim aşamaları (her bina 3 aşama)

| aşama | dosya soneki | oyun seviyesi | genel görünüm |
|---|---|---|---|
| 1 | `_s1` | seviye 1-4 | Basit, küçük, mütevazı, ahşap/saman ağırlıklı, bakımsız değil ama sade |
| 2 | `_s2` | seviye 5-9 | Daha büyük/yüksek, taş temel, kiremit/ağaç çatı, ek yapı (baca, ek oda), daha fazla detay |
| 3 | `_s3` | seviye 10+ | Gösterişli: taş+ahşap karışık, süslü çatı, bayrak/flama, altın/kırmızı vurgu, ek eşya/dekor; bina neredeyse tuval yüksekliğini doldurur |

Her binanın 3 aşaması **aynı binayı tanınır** kılmalı (aynı ana renk, çatı rengi ve işlev simgesi korunur), yalnızca büyür ve süslenir. Taban elması aşamalar arasında aynı kalmalı.

## 5. Binalar (8 bina x 3 aşama = 24 PNG, hepsi 128x128, anchor (64,127))

| id | bina | işlev simgesi / ana görünüm | s1 | s2 | s3 |
|---|---|---|---|---|---|
| `belediye` | Belediye Binası | Köyün merkezi; çan kulesi/saat benzeri kule (yazı yok), mavi bayrak | Küçük ahşap toplantı salonu, küçük çan çatıda | Taş temelli iki katlı salon, çan kulesi | Büyük taş-ahşap malikane, yüksek kule, altın çan, mavi-altın flamalar |
| `oduncu` | Oduncu | Odun yığını, balta, kütük; ahşap | Küçük kulübe, önünde birkaç kütük, kütük bloğu + balta | Daha geniş kulübe, yığılmış odun, kereste rafı | Büyük kereste atölyesi, testere tezgâhı, yüksek odun istifi |
| `tas_ocagi` | Taş Ocağı | Kaya, kazma, taş bloklar; gri tonlar | Açık çukur, birkaç taş blok, kazma | Taş kesme tezgâhı, vinç (basit), kesilmiş bloklar | Büyük ocak, ahşap vinç + araba, düzenli taş istifleri |
| `demirci` | Demirci | Örs, ocak, bacadan duman; kırmızı-turuncu sıcak parıltı | Açık sundurma altında örs ve küçük ocak | Taş ocaklı atölye, silah rafı, baca | Büyük taş demirhane, çift baca, parlayan ocak, sergilenen kılıç/zırhlar |
| `sifahane` | Şifahane | Beyaz/kemik duvarlar, sade yeşil-altın şifa sembolü (yaprak/şişe; haç kullanma), bitki sepetleri | Küçük beyaz kulübe, şifalı ot sepetleri | Daha geniş şifahane, ot bahçesi, yeşil çatı | Büyük taş şifahane, kubbeli çatı, altın şifa sembolü, çiçekli bahçe |
| `kisla` | Kışla | Askeri; antrenman mankeni, kalkan ve silah rafı, kırmızı bayrak | Ahşap uzun baraka, yanında antrenman mankeni | Taş temelli baraka, silah rafı, kırmızı flama | Büyük kışla kalesi, taş duvar, avlu, kırmızı-altın bayraklar |
| `simyaci` | Simyacı | Kazan, renkli şişeler, mor/yeşil duman | Küçük kulübe, önünde kaynayan kazan | Taş kulübe, raflarda şişeler, bacadan mor duman | Kuleli simya laboratuvarı, cam şişeler, mor kubbe, yükselen duman |
| `hazine` | Hazine | Sağlam yapı, demir kapı, altın sandıklar | Küçük taş depo, demir kapılı, bir sandık | Büyük taş depo, güçlendirilmiş kapı, yığılmış sandıklar | Kale kasası: altın çatı detayları, dışarıda altın yığınları, muhafız bayrağı |

## 6. Dosya listesi (çıktı: `public/assets/koy/`)

| grup | dosyalar | adet |
|---|---|---|
| Zemin | `cim_1.png`, `cim_2.png`, `cim_3.png`, `yol_1.png`, `yol_2.png` | 5 |
| Slot | `slot_bos.png` | 1 |
| Binalar | `bina_<id>_s1.png`, `bina_<id>_s2.png`, `bina_<id>_s3.png` (`<id>` yukarıdaki 8 id) | 24 |

Örnek: `bina_demirci_s2.png`, `bina_tas_ocagi_s3.png`.
Toplam: **30 PNG**.

## 7. Öncelik

- P1: `cim_1..3`, `yol_1`, `slot_bos`, `bina_belediye_s1`, `bina_oduncu_s1`.
- P2: diğer binaların `_s1` aşamaları (`tas_ocagi`, `demirci`, `sifahane`, `kisla`, `simyaci`, `hazine`).
- P3: tüm `_s2`, sonra tüm `_s3`.
