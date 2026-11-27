# 01 - Kahraman (ana karakter)

Önce `00-genel-kurallar.md` dosyasını uygula. Bu karakter **stil referansıdır**: sonraki tüm karakterler bunun stiline uymalı. Önce bunu üret.

## Karakter

| id | Açıklama | Kare boyutu | Anchor | Yön | Çıktı |
|---|---|---|---|---|---|
| `kahraman` | Orta çağ maceracısı. Kısa kahverengi saç, açık ten, mavi yün tunik (`#3C5A8C`) üstüne deri yelek (`#8B5A34`), deri kemer ve çizmeler, sağ elinde düz demir kısa kılıç (çelik `#9FB4C7`, kabza altın `#E2B94A`), sol elde zırhsız (kalkan YOK). Omuzda kısa kırmızı pelerin (`#B23A33`) küçük detay olarak. Sade, "başlangıç seviyesi" görünüm (efsanevi zırh yok). | 64x64 | (32,60) | 4 (SE,SW,NE,NW) | `public/assets/kahraman/kahraman.png` + `kahraman.json` |

Not: Oyunda ekipman değişimi sprite'a yansımayacak; tek sabit görünüm yeterli.

## Animasyonlar (sheet satır sırası bu sıradır)

| animasyon | kare | fps | loop | satır (row) | açıklama |
|---|---|---|---|---|---|
| `idle` | 4 | 6 | evet | 0 | Hafif nefes alma, kılıç aşağıda hazır. Ayaklar sabit. |
| `walk` | 6 | 10 | evet | 4 | Yürüme döngüsü, ilk ve son kare dikişsiz birleşsin. |
| `attack` | 5 | 12 | hayır | 8 | Kılıç darbesi: hazırlık, savurma, **vuruş (3. kare, hitFrame=2)**, takip, toparlanma. Hareket baktığı yöne doğru. |
| `hurt` | 2 | 10 | hayır | 12 | Vuruş yemiş geri sarsılma, kısa kırmızımsı beyaz parlama olmadan (efekti oyun ekler). |
| `death` | 5 | 8 | hayır | 16 | Dizlerinin üstüne çökme ve yere yığılma; 5. kare yerde yatan hal (son kare kalıcı). |

Her animasyon **4 yön** x kare: SE, SW, NE, NW sırasıyla art arda 4 satır.

## Sheet ölçüleri

- Genişlik: 6 kare x 64 = **384 px**. Yükseklik: 5 animasyon x 4 yön = 20 satır x 64 = **1280 px**. Yani `kahraman.png` = **384x1280**.
- idle/hurt/attack/death'in kullanılmayan sağ hücreleri şeffaf.

## Beklenen JSON (`kahraman.json`)

```json
{
  "id": "kahraman",
  "frameWidth": 64,
  "frameHeight": 64,
  "anchor": { "x": 32, "y": 60 },
  "directions": ["SE", "SW", "NE", "NW"],
  "animations": {
    "idle":   { "row": 0,  "frames": 4, "fps": 6,  "loop": true },
    "walk":   { "row": 4,  "frames": 6, "fps": 10, "loop": true },
    "attack": { "row": 8,  "frames": 5, "fps": 12, "loop": false, "hitFrame": 2 },
    "hurt":   { "row": 12, "frames": 2, "fps": 10, "loop": false },
    "death":  { "row": 16, "frames": 5, "fps": 8,  "loop": false }
  }
}
```

## Ek notlar

- Silah ucu/kılıç savurması 64x64 hücre dışına taşmamalı.
- Dövüş genelde SE/SW (aşağı bakan) yönlerde görülecek; bu satırlara özellikle özen göster, NE/NW arkadan görünüm daha sade olabilir.
- Zemin gölgesi her karede aynı yerde (ayak noktası etrafında).
