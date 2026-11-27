# docs/codex - Asset İstekleri (Codex / GPT için)

Bu klasördeki dosyalar, oyunun görsel asset'lerini üretmek için hazırlanmış **bağımsız** isteklerdir. Oyun: orta çağ fantastik, 2D izometrik idle/autobattler RPG + köy kurma. Her dosya kendi içinde yeterlidir; ortak kurallar `00-genel-kurallar.md` içindedir ve **her zaman önce okunmalıdır**.

## Dosyalar

| dosya | içerik | adet (yaklaşık) |
|---|---|---|
| `00-genel-kurallar.md` | Stil, palet, projeksiyon, boyutlar, sprite sheet + JSON şeması, adlandırma, kontrol listesi | - |
| `01-kahraman.md` | Ana kahraman sheet'i (4 yön, 5 animasyon) | 1 sheet + json |
| `02-yoldaslar.md` | Savaşçı, okçu, rahip (rahipte `cast`) | 3 sheet + json |
| `03-dusmanlar.md` | 17 düşman (5 boss dahil), 2 yönlü | 17 sheet + json |
| `04-zemin-ve-dungeon.md` | 5 tema: zemin, duvar, prop | 55 PNG |
| `05-koy-binalari.md` | Köy zemini, slot işareti, 8 bina x 3 aşama | 30 PNG |
| `06-esya-ikonlari.md` | Ekipman, hammadde, para ikonları (48x48) | 31 PNG |
| `07-arayuz.md` | Panel, düğme, nadirlik çerçevesi, barlar, stat/küçük ikonlar | 25 PNG |

## Öncelik sırası

| sıra | paket | kapsam | neden |
|---|---|---|---|
| P1 | Kahraman | `01-kahraman.md` | Stil referansı; oyunun ana karakteri |
| P1 | Mahzen düşmanları | `fare`, `iskelet`, `iskelet_boss` (`03`) | İlk dungeon |
| P1 | Mahzen tema | `mahzen_*` zemin 3, duvar 3, prop 5 (`04`) | İlk dungeon sahnesi |
| P1 | Köy temeli | `cim_1..3`, `yol_1`, `slot_bos`, `bina_belediye_s1`, `bina_oduncu_s1` (`05`) | Köy ekranı |
| P2 | Çekirdek UI ve ikonlar | `07` panel/düğme/bar/nadirlik, `06` P1 listesi | Envanter ve HUD |
| P2 | Diğer binalar s1 | `05` P2 | Köy ilerlemesi |
| P3 | Yoldaşlar | `02-yoldaslar.md` | Kışla sonrası |
| P3 | Magara + Mezarlik düşman ve tema | `03`, `04` | Dungeon 2-3 |
| P4 | Kale + Ejderha İni düşman ve tema | `03`, `04` | Dungeon 4-5 |
| P5 | Bina s2/s3, kalan ikonlar ve UI | `05`, `06`, `07` | Cila |

Önce **kahramanı** üret ve onaylat; diğer tüm karakterler onun stilini referans alır.

## Teslim yöntemi

1. Her dosyayı ilgili istek dosyasında yazan yola koy: `public/assets/<kategori>/<id>.png` (animasyonlu birimlerde yanına `<id>.json`).
2. Kategoriler: `kahraman`, `yoldas`, `dusman`, `zemin`, `koy`, `ikon`, `ui`.
3. Teslimi paketler halinde yap (yukarıdaki P1, P2... sırasıyla). Her paketle birlikte ilgili istek dosyasındaki kontrol listesini (`00-genel-kurallar.md` bölüm 7) işaretlenmiş olarak raporla.
4. Belirsizlik varsa isteği olabildiğince yalın yorumla; istekte olmayan ekstra asset üretme. Üretemediğin ya da boyutu tutturamadığın dosyayı raporda açıkça listele.
5. Id'ler birebir korunmalı; kod bu isimlere bağlı olacak.

Oyun, asset gelene kadar yer tutucu renkli kutularla çalışır; teslim edilen dosyalar yer tutucuların yerine geçecektir.

## Asset'ler nasıl eklenir

1. PNG'yi (animasyonlu birimlerde yanına aynı adlı `.json`) `public/assets/<kategori>/<id>.png` olarak koy
   (kategoriler: `kahraman`, `yoldas`, `dusman`, `zemin`, `koy`, `ikon`, `ui`).
2. `npm run dev` çalıştır (zaten açıksa gerek yok): `public/assets/manifest.json` otomatik yeniden üretilir ve sayfa yenilenir.
   Elle üretmek için `npm run assets`; `npm run build` de önce manifest üretir.
3. Oyun yalnızca manifest'te listelenen dosyaları yükler; olmayanlar için yer tutucu çizer (404 isteği yapılmaz).
   Sheet JSON'u geçersizse veya PNG boyutu metadata ile uyuşmazsa konsola tek uyarı yazılır ve yer tutucu kullanılır.
4. Id eşlemeleri (core id → asset id): `src/render/themes.ts` (`ENEMY_VISUALS`, `ICON_BY_BASE`, `MATERIAL_ICON`, tema prop listeleri).
