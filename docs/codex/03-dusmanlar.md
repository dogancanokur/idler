# 03 - Düşmanlar

Önce `00-genel-kurallar.md` uygula; stil `01-kahraman.md` ile uyumlu olmalı.

## OVERRIDE: Yön sayısı

> **Düşmanlar için yalnızca 2 yön gerekir: SE ve SW** (sheet'te sırayla 2 satır). NE ve NW ÇİZİLMEYECEK.
> Bu, `00-genel-kurallar.md` içindeki "4 yön" kuralının bu dosya için geçerli istisnasıdır.
> Düşmanlar oyunda hep oyuncunun karşısında durur (ekrana doğru bakar). SW, SE'nin aynası olabilir ama ışık sol-üstte olduğundan tercihen ayrı çiz.
> JSON'da `"directions": ["SE", "SW"]` olacak; bir animasyonun ilk satırı `row`, SW satırı `row+1`.

## Animasyonlar (tüm düşmanlar)

| animasyon | kare | fps | loop | açıklama |
|---|---|---|---|---|
| `idle` | 4 | 6 | evet | Bekleme (türüne uygun: hayalet süzülür, ejderha nefes alır). |
| `walk` | 6 | 10 | evet | Yaklaşma/hareket. Hayalet ve ruh benzerleri süzülür. |
| `attack` | 5 | 12 | hayır | Saldırı; vuruş anı 3. kare (`hitFrame: 2`). Okçu/arbaletçi/nekromant: ateş/büyü anı 3. kare (mermi/ efekt çizilmez, oyun ekler). |
| `hurt` | 2 | 10 | hayır | Sarsılma. |
| `death` | 5 | 8 | hayır | Ölüm; son kare kalıcı (kalıntı: kemik yığını, leş, duman izi vb. türüne göre). Boss ölümü daha dramatik olabilir ama 5 kare. |

Satır sırası (2 yön): idle 0, walk 2, attack 4, hurt 6, death 8. Toplam 10 satır.

## Boyut sınıfları

| sınıf | kare boyutu | anchor | sheet boyutu (6 kare genişlik, 10 satır) |
|---|---|---|---|
| Normal | 64x64 | (32,60) | **384x640** |
| Boss (dungeon patronu) | 96x96 | (48,92) | **576x960** |
| Dev boss (ejderha) | 128x128 | (64,124) | **768x1280** |

Küçük yaratıklar (fare, kobold, goblin) 64x64 kare içinde olsa da gerçek boyları küçüktür (fare ~22 px boy). Kare boyutu sabit, içerik küçük olabilir; ayak noktası yine anchor'da.
Anchor her zaman karenin alt-ortası (boss'larda alttan 4 px yukarı).

## Dungeon 1 - Terk Edilmiş Mahzen (tema: `mahzen`) - ÖNCELİK P1

| id | Ad | Açıklama | Boyut | Boss? |
|---|---|---|---|---|
| `fare` | Fare | Büyük, kirli kahverengi-gri fare, kırmızı gözler, uzun pembemsi kuyruk. Dört ayak üstünde. Küçük ve hızlı görünüm. | 64x64 | hayır |
| `iskelet` | İskelet | Kemik beyazı (`#F4EEDC`) iskelet savaşçı, paslı kısa kılıç, çatlak kafatası, yırtık kumaş parçası. | 64x64 | hayır |
| `iskelet_boss` | İskelet Şefi | `iskelet`in büyük versiyonu: boynuzlu/taçlı kafatası, paslı büyük kılıç, omuzluklu pas rengi zırh parçaları, gözlerde soluk mor ışık. | 96x96 | **Mahzen bossu** |

## Dungeon 2 - Goblin Mağarası (tema: `magara`) - P2

| id | Ad | Açıklama | Boyut | Boss? |
|---|---|---|---|---|
| `goblin` | Goblin | Küçük, yeşil derili (`#5C8F3E`), sivri kulaklı, çarpık duruşlu; paçavra deri giysi, elinde çivili sopa/hançer. | 64x64 | hayır |
| `goblin_okcu` | Goblin Okçu | Goblin ile aynı ırk, ama elinde basit kısa yay, sırtında ok kılıfı, hafif geride duran poz. | 64x64 | hayır |
| `kurt` | Kurt | Gri-kahverengi vahşi kurt, dört ayak, dişler görünür. Yan profile yakın duruş, SE/SW'ye göre uzun gövde. | 64x64 | hayır |
| `goblin_boss` | Goblin Şefi | `goblin`in büyük, şişman, taçlı (kemik/demir parçalardan yapılmış) versiyonu; büyük çekiç/sopa, kürk omuzluk. | 96x96 | **Mağara bossu** |

## Dungeon 3 - Lanetli Mezarlık (tema: `mezarlik`) - P3

| id | Ad | Açıklama | Boyut | Boss? |
|---|---|---|---|---|
| `zombi` | Zombi | Çürümüş soluk yeşil-gri ten, yırtık köylü giysisi, öne sarkık kollar, sendeleyen yürüyüş. | 64x64 | hayır |
| `hayalet` | Hayalet | Yarı saydam (alpha ~%70) soluk mavi-yeşil (`#7FD6A8` tonları) süzülen hayalet, alt gövde sisleşip kaybolur, ayakları yok (anchor yine y=60'ta, gölge zayıf). Boş göz çukurları. | 64x64 | hayır |
| `nekromant` | Nekromant | Koyu mor (`#6B4A9C`) kapüşonlu cübbe, kemik süslemeli asa (ucunda küçük mor ışık), solgun yüz. Büyü anı: asayı kaldırma. | 96x96 | **Mezarlık bossu** |

Not: Mezarlık bossu `nekromant`'tır (ayrı `_boss` varyantı yok); bu yüzden 96x96 çizilir.

## Dungeon 4 - Haydut Kalesi (tema: `kale`) - P4

| id | Ad | Açıklama | Boyut | Boss? |
|---|---|---|---|---|
| `haydut` | Haydut | Kapüşonlu/maskeli insan, koyu kahverengi deri giysi, elinde hançer veya kısa kılıç, çevik duruş. | 64x64 | hayır |
| `arbaletci` | Arbaletçi | Haydut benzeri hafif zırhlı insan, elinde ağır arbalet (ok görseli yok), yeşil-kahve ton. | 64x64 | hayır |
| `sovalye` | Şövalye | Tam plaka zırhlı, kırmızı armasız sade tüyle kaplı miğfer, büyük kalkan + uzun kılıç. Normal düşmandır (64x64 içinde en iri). | 64x64 | hayır |
| `sovalye_boss` | Kara Şövalye | `sovalye`nin büyük, siyah-kırmızı (`#2A2330` + `#B23A33`) zırhlı, pelerinli, iki elli büyük kılıçlı versiyonu. | 96x96 | **Kale bossu** |

## Dungeon 5 - Ejderha İni (tema: `ejderha_ini`) - P5

| id | Ad | Açıklama | Boyut | Boss? |
|---|---|---|---|---|
| `kobold` | Kobold | Küçük, kırmızımsı-turuncu pullu sürüngen insansı, küçük boynuzlar, hançer veya meşale, çömelmiş duruş. | 64x64 | hayır |
| `ejderha_yavrusu` | Ejderha Yavrusu | Küçük, kanatları yeni gelişen koyu kırmızı (`#B23A33`) ejderha yavrusu, kuyruklu, dört ayak veya yarı çömelik. Ejderhanın küçük, sevimli olmayan versiyonu (aynı renk dili). | 64x64 | hayır |
| `ejderha` | Ejderha | Büyük yetişkin ejderha: koyu kırmızı pullar, altın-bej karın, geniş kanatlar (yarı katlı veya açık), boynuzlu baş, uzun kuyruk. Nefes saldırısı anında ağzı açık (ateş efekti ÇİZİLMEZ). Çok daha büyük ve tehditkar. | **128x128** | **Ejderha İni bossu** |

## Sheet çıktıları (özet tablo)

| id | klasör/dosya | kare | sheet boyutu | JSON |
|---|---|---|---|---|
| fare | `public/assets/dusman/fare.png` | 64x64 | 384x640 | `fare.json` |
| iskelet | `.../iskelet.png` | 64x64 | 384x640 | `iskelet.json` |
| iskelet_boss | `.../iskelet_boss.png` | 96x96 | 576x960 | `iskelet_boss.json` |
| goblin | `.../goblin.png` | 64x64 | 384x640 | `goblin.json` |
| goblin_okcu | `.../goblin_okcu.png` | 64x64 | 384x640 | `goblin_okcu.json` |
| kurt | `.../kurt.png` | 64x64 | 384x640 | `kurt.json` |
| goblin_boss | `.../goblin_boss.png` | 96x96 | 576x960 | `goblin_boss.json` |
| zombi | `.../zombi.png` | 64x64 | 384x640 | `zombi.json` |
| hayalet | `.../hayalet.png` | 64x64 | 384x640 | `hayalet.json` |
| nekromant | `.../nekromant.png` | 96x96 | 576x960 | `nekromant.json` |
| haydut | `.../haydut.png` | 64x64 | 384x640 | `haydut.json` |
| arbaletci | `.../arbaletci.png` | 64x64 | 384x640 | `arbaletci.json` |
| sovalye | `.../sovalye.png` | 64x64 | 384x640 | `sovalye.json` |
| sovalye_boss | `.../sovalye_boss.png` | 96x96 | 576x960 | `sovalye_boss.json` |
| kobold | `.../kobold.png` | 64x64 | 384x640 | `kobold.json` |
| ejderha_yavrusu | `.../ejderha_yavrusu.png` | 64x64 | 384x640 | `ejderha_yavrusu.json` |
| ejderha | `.../ejderha.png` | 128x128 | 768x1280 | `ejderha.json` |

Toplam: 17 düşman sheet'i.

## Beklenen JSON örneği (`iskelet_boss.json`, 96x96)

```json
{
  "id": "iskelet_boss",
  "frameWidth": 96,
  "frameHeight": 96,
  "anchor": { "x": 48, "y": 92 },
  "directions": ["SE", "SW"],
  "animations": {
    "idle":   { "row": 0, "frames": 4, "fps": 6,  "loop": true },
    "walk":   { "row": 2, "frames": 6, "fps": 10, "loop": true },
    "attack": { "row": 4, "frames": 5, "fps": 12, "loop": false, "hitFrame": 2 },
    "hurt":   { "row": 6, "frames": 2, "fps": 10, "loop": false },
    "death":  { "row": 8, "frames": 5, "fps": 8,  "loop": false }
  }
}
```

(Normal düşmanlarda `frameWidth/Height: 64`, `anchor: {32,60}`; ejderhada `128`, `anchor: {64,124}`.)
