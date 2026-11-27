# 02 - Yoldaşlar (companions)

Önce `00-genel-kurallar.md` uygula; stil `01-kahraman.md` ile aynı olmalı (aynı dış hat, ışık, oran).
Üç sınıf var. Hepsi **64x64 kare, anchor (32,60), 4 yön (SE,SW,NE,NW)**. Kahramandan **ayırt edilebilir** olmalı (kahraman mavi tunik; yoldaşlar farklı baskın renkler).

## Karakterler

| id | Sınıf | Açıklama | Baskın renk | Çıktı |
|---|---|---|---|---|
| `savasci` | Savaşçı (tank) | Yuvarlak ahşap-demir kalkan (sol kol), demir kask, zincir/plaka göğüslük, tek elli kısa kılıç veya gürz. Geniş, sağlam siluet. | gri-çelik `#8A7A78`/`#9FB4C7`, kırmızı detay `#B23A33` | `public/assets/yoldas/savasci.png` + `.json` |
| `okcu` | Okçu (yüksek hasar, düşük HP) | Kapüşonlu yeşil pelerin, hafif deri zırh, sırtta ok kılıfı, ellerde uzun yay. Zarif/ince siluet. | yeşil `#2F5A34`/`#5C8F3E`, deri `#8B5A34` | `public/assets/yoldas/okcu.png` + `.json` |
| `rahip` | Rahip (iyileştirici) | Uzun açık keten cüppe, altın süslü omuz örtüsü, elde altın uçlu asa/değnek. Yumuşak ışık detayı sadece asa ucunda. | kemik beyazı `#F4EEDC`, altın `#E2B94A` | `public/assets/yoldas/rahip.png` + `.json` |

## Animasyonlar

Savaşçı ve okçu: kahramanla **aynı set**. Rahip: aynı set **+ `cast`**.

| animasyon | kare | fps | loop | savasci | okcu | rahip | açıklama |
|---|---|---|---|---|---|---|---|
| `idle` | 4 | 6 | evet | x | x | x | Nefes alma, hazır duruş. |
| `walk` | 6 | 10 | evet | x | x | x | Yürüme döngüsü. |
| `attack` | 5 | 12 | hayır | x | x | x | Savaşçı: kılıç/kalkan darbesi. Okçu: yayı çekip ok bırakma (ok görseli çizilmez, sadece yay hareketi; vuruş/bırakma 3. kare). Rahip: asa ile yakın vuruş (zayıf). `hitFrame: 2`. |
| `hurt` | 2 | 10 | hayır | x | x | x | Sarsılma. |
| `death` | 5 | 8 | hayır | x | x | x | Yere yığılma, son kare kalıcı. (Yoldaş ölünce "yaralı/ölü" durumuna geçecek.) |
| `cast` | 5 | 10 | hayır | - | - | x | Rahip iyileştirme: iki elle/asayı yukarı kaldırıp bırakma, asa ucunda küçük altın parıltı (parıltı 64x64 içinde kalsın, ışık halkası YOK, efekti oyun ekler). Etki anı 3. kare: `hitFrame: 2`. |

## Sheet satır sırası ve boyut

Satır sırası (her animasyon 4 yön = 4 satır):

| sınıf | satır sırası | toplam satır | sheet boyutu |
|---|---|---|---|
| savasci, okcu | idle 0, walk 4, attack 8, hurt 12, death 16 | 20 | **384x1280** |
| rahip | idle 0, walk 4, attack 8, hurt 12, death 16, cast 20 | 24 | **384x1536** |

(Genişlik = 6 kare x 64 = 384.)

## Beklenen JSON (örnek: `rahip.json`; savasci/okcu aynı, `cast` olmadan)

```json
{
  "id": "rahip",
  "frameWidth": 64,
  "frameHeight": 64,
  "anchor": { "x": 32, "y": 60 },
  "directions": ["SE", "SW", "NE", "NW"],
  "animations": {
    "idle":   { "row": 0,  "frames": 4, "fps": 6,  "loop": true },
    "walk":   { "row": 4,  "frames": 6, "fps": 10, "loop": true },
    "attack": { "row": 8,  "frames": 5, "fps": 12, "loop": false, "hitFrame": 2 },
    "hurt":   { "row": 12, "frames": 2, "fps": 10, "loop": false },
    "death":  { "row": 16, "frames": 5, "fps": 8,  "loop": false },
    "cast":   { "row": 20, "frames": 5, "fps": 10, "loop": false, "hitFrame": 2 }
  }
}
```

## Notlar

- Yoldaşların ekipmanı yok; tek sabit görünüm yeterli.
- Üç yoldaş yan yana durunca (kahramanla birlikte 4 karakter) silüetleri ve renkleri net ayrışmalı.
