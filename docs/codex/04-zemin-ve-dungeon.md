# 04 - Zemin ve Dungeon Karoları

Önce `00-genel-kurallar.md` uygula. Tüm dosyalar **tek tek PNG** (sprite sheet / JSON yok). Çıktı klasörü: `public/assets/zemin/`.

## Geometri kuralları (hepsi için geçerli)

| tür | tuval | taban elması (footprint) | anchor (yerleştirme noktası) |
|---|---|---|---|
| Zemin karosu | **64x32** | tüm tuvali kaplayan elmas: üst (32,0), sağ (63,16), alt (32,31), sol (0,16); elmas dışı şeffaf | (32,16) karo merkezi |
| Duvar bloğu | **64x64** | alt 32 satırdaki elmas (y=32..63) | (32,48) karo merkezi |
| Prop (obje) | **64x64** | alt 32 satırdaki elmas; obje bu elmasın üzerinde durur | (32,48) karo merkezi |

- Duvar bloğu = izometrik küp: üst yüz elması y=0..31 aralığında, sol yüz (SW'ye bakan) ve sağ yüz (SE'ye bakan) 32 px yüksekliğinde dikey kenarlı. Işık sol-üstten: **üst yüz en açık, sol yüz orta, sağ yüz en koyu**. Duvar blokları yan yana dizildiğinde (sol/sağ kenarlar ve alt köşeler) süreklilik göstermeli; yüzler karo sınırına tam oturmalı.
- Zemin karoları kenar/dikiş çizgisi içermesin; 3x3 döşenince tekrar eden tek bir "ızgara" kontrast çizgisi oluşmasın (hafif taş derzleri serbest, ama kenarlara taşan koyu çerçeve YOK).
- Zemin karolarının 3 varyantı birbirine **yan yana döşenebilmeli** (aynı ortalama renk, farklı detay).
- Prop'lar 64x64 içinde, taban elmasının içine sığmalı (en fazla 1 karo kaplar); yükseklik 64 px'e kadar çıkabilir (üstte boşluk bırak). Prop'ların altında küçük zemin gölgesi olsun. Prop'larda **şeffaf arka plan**, zemin dokusu YOK.

## Tema renk yönleri

| tema | dungeon | genel hava | baskın renkler |
|---|---|---|---|
| `mahzen` | Terk Edilmiş Mahzen | nemli taş zindan, loş, eski | tas_koyu/tas_orta, golge_mor, soluk yosun `#2F5A34` küçük lekeler |
| `magara` | Goblin Mağarası | kayalık yer altı mağarası, toprak ve kaya | ahsap_koyu toprak `#5E3B26`, tas_orta, kristal mavi/yeşil vurgu |
| `mezarlik` | Lanetli Mezarlık | gece, sisli, cansız toprak, lanetli | soluk mor-gri `#3A2E3F`, solgun yeşil `#2F5A34`, ruh yeşili vurgu `#7FD6A8` |
| `kale` | Haydut Kalesi | taş kale avlusu/koridoru, ahşap ve demir | tas_acik/tas_orta, ahsap_orta, kırmızı küçük detay |
| `ejderha_ini` | Ejderha İni | volkanik kaya, kor, altın | siyah-kahve kaya `#2A2330`, kırmızı-turuncu kor `#B23A33`/`#F28C28`, altın |

## Zemin karoları (3 tema x 3 = 15 dosya, 64x32)

| id | tema | açıklama |
|---|---|---|
| `mahzen_zemin_1` | mahzen | Düzgün gri taş plakalar, ince derzler |
| `mahzen_zemin_2` | mahzen | Çatlak taş, küçük yosun lekesi |
| `mahzen_zemin_3` | mahzen | Eski, aşınmış taş, birkaç kemik kırıntısı/çakıl |
| `magara_zemin_1` | magara | Sıkışmış kahverengi toprak, küçük taşlar |
| `magara_zemin_2` | magara | Kayalık düzensiz zemin, çatlaklar |
| `magara_zemin_3` | magara | Toprak + küçük taş yığıntısı / hafif su birikintisi |
| `mezarlik_zemin_1` | mezarlik | Ölü, soluk çimenli koyu toprak |
| `mezarlik_zemin_2` | mezarlik | Çatlak mezar taşı kaldırımı, yosunlu |
| `mezarlik_zemin_3` | mezarlik | Çıplak lanetli toprak, soluk mor-yeşil sis lekesi |
| `kale_zemin_1` | kale | Düzgün açık gri kesme taş plakalar |
| `kale_zemin_2` | kale | Taş plakalar + kırık/çatlak bir plaka |
| `kale_zemin_3` | kale | Taş zemin üzerinde toz/saman kırıntıları |
| `ejderha_ini_zemin_1` | ejderha_ini | Koyu volkanik kaya, ince kor-kırmızı çatlaklar |
| `ejderha_ini_zemin_2` | ejderha_ini | Kül ve kömür rengi pürüzlü kaya |
| `ejderha_ini_zemin_3` | ejderha_ini | Kaya + dağınık altın para/pul kırıntıları |

## Duvar blokları (5 tema x 3 = 15 dosya, 64x64)

Her tema için 3 varyant. Hepsi kübik, yan yana dizilebilir.

| id | tema | açıklama |
|---|---|---|
| `mahzen_duvar_1` | mahzen | Düz gri taş tuğla duvar |
| `mahzen_duvar_2` | mahzen | Yosunlu / nemli lekeli, bir tuğla eksik |
| `mahzen_duvar_3` | mahzen | Sol yüzünde küçük demir parmaklıklı ark/nişi olan duvar |
| `magara_duvar_1` | magara | Pürüzlü kahverengi-gri kaya duvarı |
| `magara_duvar_2` | magara | Kayada küçük mavi/yeşil kristal damarı |
| `magara_duvar_3` | magara | Kökler/toprak sarkan kaya duvarı |
| `mezarlik_duvar_1` | mezarlik | Alçak, yosunlu taş mezarlık duvarı (kübik, yine 64x64) |
| `mezarlik_duvar_2` | mezarlik | Çatlak duvar, üstünde sarmaşık |
| `mezarlik_duvar_3` | mezarlik | Duvar sol yüzünde oyma haç/nişi (yazı yok) |
| `kale_duvar_1` | kale | Düzgün açık gri kale taş duvarı |
| `kale_duvar_2` | kale | Ahşap kirişli kale duvarı |
| `kale_duvar_3` | kale | Üstünde mazgal (siper) dişleri olan duvar; bloğun üst yüzünde 2 siper dişi, toplam yükseklik 64'ü aşmasın |
| `ejderha_ini_duvar_1` | ejderha_ini | Siyah volkanik kaya duvarı |
| `ejderha_ini_duvar_2` | ejderha_ini | Kor-kırmızı parlayan çatlaklı kaya |
| `ejderha_ini_duvar_3` | ejderha_ini | Sivri uçlu kaya + gömülü kemik/pul parçaları |

## Prop'lar (5 tema x 5 = 25 dosya, 64x64, anchor (32,48))

| id | tema | açıklama |
|---|---|---|
| `mahzen_mesale` | mahzen | Yere dikili demir meşale ayağı, turuncu küçük alev (statik, tek kare; alev çizimi içinde) |
| `mahzen_varil` | mahzen | Eski ahşap varil, demir halkalar |
| `mahzen_kemik_yigini` | mahzen | Kafatası ve kemik yığını |
| `mahzen_sandik_kirik` | mahzen | Kırık ahşap sandık/kasa parçaları |
| `mahzen_orumcek_agi` | mahzen | Yerde/köşede büyük örümcek ağı + birkaç taş (ağ yarı saydam kemik rengi) |
| `magara_kristal` | magara | Mavi-yeşil parlayan kristal kümesi |
| `magara_kaya` | magara | Orta boy kaya yığını |
| `magara_mantar` | magara | Büyük soluk mantar kümesi (hafif parlak uçlar) |
| `magara_kamp_atesi` | magara | Taş halkalı küçük goblin kamp ateşi, küçük alev |
| `magara_kemik_cubuk` | magara | Yere saplı, kemik/post süslü goblin işareti direği (yazı yok) |
| `mezarlik_mezar_tasi` | mezarlik | Yuvarlak tepeli eski mezar taşı, yosunlu (yazı yok), önünde toprak höyük |
| `mezarlik_mezar_hac` | mezarlik | Taş haç mezar işareti, eğik, çatlak |
| `mezarlik_olu_agac` | mezarlik | Yapraksız, çarpık ölü ağaç (64x64'e sığacak şekilde küçük) |
| `mezarlik_lahit` | mezarlik | Taş lahit, kapağı hafif aralık |
| `mezarlik_mum_kumesi` | mezarlik | Yerde 3 yanan mum, soluk ruh yeşili/sarımsı küçük ışık |
| `kale_mesale` | kale | Taş/demir sütun meşale, alev tek karede |
| `kale_varil` | kale | Ahşap varil + saman balyası yanında |
| `kale_silah_rafi` | kale | Kılıç/mızrak dolu ahşap silah rafı |
| `kale_sandik` | kale | Demir kuşaklı sağlam ahşap sandık |
| `kale_bayrak` | kale | Bayrak direği, düz koyu kırmızı bayrak (amblem/yazı YOK) |
| `ejderha_ini_altin_yigini` | ejderha_ini | Altın para ve mücevher yığını |
| `ejderha_ini_kafatasi` | ejderha_ini | Büyük ejderha kafatası/iskelet parçası, yarı gömülü |
| `ejderha_ini_yumurta` | ejderha_ini | Büyük çatlak desenli koyu kırmızı-altın ejderha yumurtası, kor yuvasında |
| `ejderha_ini_kaya_sivri` | ejderha_ini | Sivri siyah kaya sütunları |
| `ejderha_ini_lav_catlagi` | ejderha_ini | Zeminde parlayan turuncu lav çatlağı + etrafı kaya (prop olarak, çok alçak) |

Toplam: 15 zemin + 15 duvar + 25 prop = **55 PNG**.

## Çıktı yolları

`public/assets/zemin/<id>.png` (örn. `public/assets/zemin/mahzen_zemin_1.png`).

## Öncelik

P1: `mahzen_*` (3 zemin + 3 duvar + 5 prop). Sonra sırasıyla magara, mezarlik, kale, ejderha_ini.

## Kontrol

- Her tema için 3 zemin varyantını 3x3 rastgele döşeyip dikişsizliği doğrula.
- Duvar bloklarında sol/sağ yüz renk sırası: üst > sol > sağ.
- Prop'lar tema paleti ve ışık yönüyle uyumlu, yazı yok.
