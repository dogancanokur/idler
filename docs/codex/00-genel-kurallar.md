# 00 - Genel Kurallar (TÜM isteklerin ortak kuralları)

Bu dosya `docs/codex/` altındaki tüm asset isteklerinin ortak kurallarını içerir.
Her istek dosyası bu kuralları **varsayar**; bir istek dosyasında farklı yazan yer varsa (ör. "OVERRIDE") o dosya geçerlidir.

Oyun: orta çağ fantastik temalı, 2D izometrik, idle/autobattler RPG + köy kurma. Asset'ler bir web oyununda (PixiJS) kullanılacak.

## 1. Sanat stili

- **Pixel art DEĞİL.** Temiz hatlı, hafif dolgu boyalı (lightly shaded) 2D vektör/boyama görünümü. Anti-alias'lı yumuşak kenarlar serbest.
- Her şeyde **ince koyu dış hat** (outline): `#1B1626`, yaklaşık 1 px kalınlık (64 px'lik karakterde). Siyah (#000000) kullanma.
- Gölgelendirme: tek kademe gölge + tek kademe vurgu (3 ton: gölge / ana / ışık). Gradyan, doku gürültüsü, fotogerçekçi detay yok.
- Orta çağ fantastik: deri, ahşap, taş, demir, yün kumaş. Fütüristik / modern öğe yok.
- Karakterler hafif "chibi" oranlı: baş ~1/3 boy, okunaklı siluet. Küçük boyutta (64 px) bile silüet net olmalı.
- Işık kaynağı **sol-üst** (top-left). Gölge ve koyu yüzler sağ-alt tarafa düşer. Zemin gölgesi (karakter altında) küçük yumuşak elips, `#1B1626` %30 opaklık, ayak noktası etrafında. Gölge sprite'ın parçasıdır.
- **Görsellerde hiçbir yazı/rakam/harf olmayacak.** (Tabela, kitap, rün dahil okunabilir yazı yok.)
- Aynı kategori içindeki tüm asset'ler aynı stil, aynı çizgi kalınlığı, aynı palet ile üretilmeli. İlk üretilen asset (kahraman) stil referansıdır; sonrakiler onunla uyumlu olmalı.

### Palet (ana 16 renk + vurgu)

Tüm asset'ler **öncelikle** bu paletten (ve bunların biraz açık/koyu tonlarından) renk almalı.

| # | Ad | Hex | Kullanım |
|---|---|---|---|
| 1 | murekkep | `#1B1626` | dış hat, en koyu gölge |
| 2 | golge_mor | `#3A2E3F` | koyu gölge, derin duvar |
| 3 | tas_koyu | `#5A4A52` | taş gölge |
| 4 | tas_orta | `#8A7A78` | taş ana ton |
| 5 | tas_acik | `#C4B8A8` | taş ışık |
| 6 | ahsap_koyu | `#5E3B26` | ahşap gölge, toprak |
| 7 | ahsap_orta | `#8B5A34` | ahşap/deri ana ton |
| 8 | ahsap_acik | `#C08A4E` | ahşap ışık, saman |
| 9 | cim_koyu | `#2F5A34` | çimen/yaprak gölge |
| 10 | cim_orta | `#5C8F3E` | çimen ana ton |
| 11 | cim_acik | `#A3C45A` | çimen ışık |
| 12 | kirmizi | `#B23A33` | kumaş, kan, ateş tabanı |
| 13 | mavi | `#3C5A8C` | kumaş, su, çelik yansıması |
| 14 | altin | `#E2B94A` | altın, süs, ışık |
| 15 | ten | `#E8C9A0` | deri/ten |
| 16 | kemik | `#F4EEDC` | kemik, keten, en açık vurgu |

Vurgu renkleri (sadece gerektiğinde): mor büyü `#6B4A9C`, turuncu ateş `#F28C28`, zehir/ruh yeşili `#7FD6A8`, çelik `#9FB4C7`.
Nadirlik renkleri sadece UI'da (bkz. `07-arayuz.md`), eşya ikonlarının kendisinde kullanılmaz.

## 2. Projeksiyon ve boyutlar

- **İzometrik 2:1 projeksiyon** (dimetrik). Zemin çizgileri yatayla ~26.57° (2:1 piksel oranı).
- Yön adları (ekranda): `SE` = aşağı-sağa bakan, `SW` = aşağı-sola, `NE` = yukarı-sağa, `NW` = yukarı-sola. (Oyun tasarımındaki KD/KB/GD/GB karşılığı: GD=SE, GB=SW, KD=NE, KB=NW.)
- Zemin karosu: **64x32 px** elmas (diamond). Köşeler: üst (32,0), sağ (63,16), alt (32,31), sol (0,16). Karo kenarları tam piksel sınırına oturmalı, komşu karolarla **boşluksuz** (dikişsiz) birleşmeli.
- Karakter karesi (frame): **64x64 px**. **Ayak noktası (anchor) = (x=32, y=60)**, yani karenin alt-ortası, alttan 4 px yukarıda. Karakter ayakları bu noktanın üstüne bassın; zemin gölgesi bu noktada ortalı.
- Karakter yüksekliği en fazla ~48 px (baş üstü y>=8). Silah/animasyon hiçbir yerde 64x64 kare dışına taşmamalı (kırpılma olmayacak).
- Her animasyonda ayak noktası sabit kalmalı (karakter kare içinde kaymasın), yalnızca doğal hareket (zıplama, öne eğilme) hariç.
- Büyük birimler (boss) ve binalar kendi dosyalarında belirtilen boyutları kullanır; anchor her zaman **alt-orta** kuralına göre dosyada tanımlıdır.

## 3. Dosya formatı

- **PNG, 32-bit RGBA, şeffaf arka plan** (arka plan gerçekten alpha=0; beyaz/damalı arka plan YOK).
- Piksel boyutları istekte yazan boyutlarla **birebir** olmalı (ölçekleme yapılmamış, tam sayı boyut).
- Kenarlarda "halo"/beyaz çerçeve artığı olmamalı (premultiplied alpha sorunu yok).
- Renk profili: sRGB. Sıkıştırma: kayıpsız.

## 4. Klasör ve adlandırma

Çıktı yolu: `public/assets/<kategori>/<id>.png` (ve sprite sheet'lerde `<id>.json`).
Tüm id'ler: küçük harf, ASCII, Türkçe karakter yok (ç->c, ğ->g, ı->i, ö->o, ş->s, ü->u), kelime ayracı `_`.

| Kategori (klasör) | İstek dosyası | Örnek çıktı |
|---|---|---|
| `kahraman` | 01-kahraman.md | `public/assets/kahraman/kahraman.png` + `kahraman.json` |
| `yoldas` | 02-yoldaslar.md | `public/assets/yoldas/savasci.png` + `savasci.json` |
| `dusman` | 03-dusmanlar.md | `public/assets/dusman/fare.png` + `fare.json` |
| `zemin` | 04-zemin-ve-dungeon.md | `public/assets/zemin/mahzen_zemin_1.png` |
| `koy` | 05-koy-binalari.md | `public/assets/koy/bina_demirci_s1.png` |
| `ikon` | 06-esya-ikonlari.md | `public/assets/ikon/kisa_kilic.png` |
| `ui` | 07-arayuz.md | `public/assets/ui/btn_normal.png` |

## 5. Sprite sheet düzeni (animasyonlu birimler: kahraman, yoldaş, düşman)

Her birim için **tek bir sprite sheet** (`<id>.png`) + **tek bir JSON** (`<id>.json`).

Düzen kuralları:
1. Sheet, eşit boyutlu hücrelerden (`frameWidth` x `frameHeight`) oluşan ızgaradır. **Padding, boşluk, kenar payı YOK.** Hücre (c, r) pikseli: `x = c*frameWidth`, `y = r*frameHeight`.
2. **Sütunlar = kareler (frame)**, soldan sağa, zaman sırasıyla.
3. **Satırlar = yön**. Bir animasyon, art arda **yön sayısı kadar** satır kaplar. Yön sırası her zaman: **SE, SW, NE, NW** (4 yönlü birimler) veya **SE, SW** (2 yönlü birimler, bkz. düşman override).
4. Sheet'te animasyonlar yukarıdan aşağıya, istek dosyasındaki sırayla dizilir. Bir animasyonun ilk satırı JSON'daki `row`'dur; yön `d` (0=SE,1=SW,2=NE,3=NW) satırı `row + d`'dir.
5. Sheet genişliği = `en fazla kare sayısı * frameWidth`. Kare sayısı daha az olan animasyonların kullanılmayan sağ hücreleri **tamamen şeffaf** bırakılır.
6. Sheet yüksekliği = `toplam satır * frameHeight`.
7. Tüm yönler için **4 yönü de ayrı çiz** (varsayılan). SW'yi SE'nin aynası, NW'yi NE'nin aynası olarak üretmek **kabul edilir** (ışık sol-üst olduğundan aynalama gölge tutarsızlığı yaratabilir; tercihen ayrı çiz). Aynalayarak üretildiyse bile sheet'te 4 satır dolu olmalı. İstek dosyası "2 yön" diyorsa (düşmanlar) yalnızca SE ve SW.
8. Kare üretimi zor ise: animasyon başına şerit (strip) üretip bir betikle birleştirmek serbest; teslim edilen şey birleşik sheet'tir.

### JSON metadata şeması (`<id>.json`)

```json
{
  "id": "kahraman",
  "frameWidth": 64,
  "frameHeight": 64,
  "anchor": { "x": 32, "y": 60 },
  "directions": ["SE", "SW", "NE", "NW"],
  "animations": {
    "idle":   { "row": 0,  "frames": 4, "fps": 6,  "loop": true  },
    "walk":   { "row": 4,  "frames": 6, "fps": 10, "loop": true  },
    "attack": { "row": 8,  "frames": 5, "fps": 12, "loop": false },
    "hurt":   { "row": 12, "frames": 2, "fps": 10, "loop": false },
    "death":  { "row": 16, "frames": 5, "fps": 8,  "loop": false }
  }
}
```

- `row`: animasyonun **ilk** (SE) satırı. Yön sayısı `directions` dizisinin uzunluğudur.
- `frames`: animasyondaki gerçek kare sayısı. `fps`: oynatma hızı. `loop`: döngü mü.
- `death` animasyonu `loop:false`; son kare yerde yatan cesedin son hali olmalı ve sprite o karede kalır.
- JSON geçerli (valid) olmalı, yorum satırı içermemeli.

Standart animasyon parametreleri (aksi belirtilmedikçe):

| animasyon | kare | fps | loop |
|---|---|---|---|
| idle | 4 | 6 | evet |
| walk | 6 | 10 | evet |
| attack | 5 | 12 | hayır |
| hurt | 2 | 10 | hayır |
| death | 5 | 8 | hayır |
| cast (sadece rahip) | 5 | 10 | hayır |

`attack` animasyonunda darbenin "vurduğu" an **3. karedir** (indeks 2); oyun hasarı bu kareye bağlayacak. Bunu JSON'a `"hitFrame": 2` olarak ekle (sadece attack/cast için).

## 6. Statik asset'ler (zemin, bina, ikon, UI)

- Tek PNG, şeffaf arka plan, istekte yazan boyutta. JSON gerekmez (9-slice marjinleri `07-arayuz.md` içinde sabit yazılıdır).
- Izometrik objelerde taban elması (footprint) dosyada tarif edilen konumda olmalı; anchor noktası her istekte yazılıdır.

## 7. Teslim kontrol listesi (her istek için)

- [ ] Dosya adı ve klasör, istek tablosundaki id ile birebir aynı.
- [ ] PNG boyutu tabloyla birebir; RGBA; arka plan şeffaf.
- [ ] Paletle uyumlu, dış hat `#1B1626`, ışık sol-üstten.
- [ ] Görselde yazı/rakam yok.
- [ ] Animasyonlu sheet: hücre boyutu doğru, padding yok, satır/yön sırası SE,SW,NE,NW (veya SE,SW), kullanılmayan hücreler şeffaf.
- [ ] Animasyonlu sheet: ayak noktası tüm karelerde (32,60) veya istekte yazan noktada; hiçbir şey hücre dışına taşmıyor.
- [ ] JSON var, geçerli, `row`/`frames` değerleri sheet ile tutarlı.
- [ ] Zemin karoları dikişsiz birleşiyor (yan yana 3x3 döşeyip kontrol et).
- [ ] Aynı kategorideki asset'ler stilce tutarlı.
- [ ] Teslim edilen her dosya `README.md` içindeki yönteme göre klasöre konmuş.

## 8. Genel notlar

- Oyun tasarımında olmayan şey çizme (ekstra düşman, bina, eşya, yazı vb.). Belirsizlik varsa en yalın yorumu seç.
- Her istek dosyasında "öncelik" sütunu varsa P1 en önce üretilir (bkz. `README.md`).
