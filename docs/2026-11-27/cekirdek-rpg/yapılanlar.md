# Çekirdek RPG (Faz 2) — Yapılanlar

Tamamı `src/core/` altında saf TypeScript (DOM/PixiJS yok), seed'li RNG ile deterministik.
Genel API `src/core/index.ts`'den dışa aktarılır.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `types.ts` | Slot (7), Rarity 0-4, StatKey, AffixStat, MaterialId (7), Item, CombatStats, Türkçe adlar/renkler |
| `rng.ts` | mulberry32; durum `{ s: uint32 }` GameState içinde (serileştirilebilir). nextFloat/range/int/chance/pick/weightedIndex |
| `state.ts` | GameState, Hero, Enemy, RunState, DungeonProgress, LifetimeStats, `newGame(seed, now)`; köy/yoldaş/prestige yer tutucu tipleri |
| `hero.ts` | xpToNext, türetilmiş statlar (önbellekli, `hero.rev`), gainXp, allocateStatPoints |
| `combat.ts` | Hasar formülü, hedef seçimi, `combatTick` (zamanlayıcı tabanlı), savaş dışı regen |
| `dungeon.ts` | Dalga üretimi, ölçekleme, kilitler, koşu durum makinesi (`runStep`), ölüm, güvenli aktarma |
| `loot.ts` | Nadirlik ağırlıkları, eşya üretimi, affix, satış değeri |
| `actions.ts` | Oyuncu eylemleri (UI çağırır) |
| `sim.ts` | `step`, `catchUp`, özet (`ProgressSummary`) |
| `save.ts` | serialize/deserialize, `version` + `MIGRATIONS` dizisi |
| `events.ts` | `EventBus` (serileştirilmez, 50'lik halka tampon + dinleyiciler) |
| `format.ts` | `formatNumber` (1.23K, 4.5M, 7.8B...), `formatDuration` |
| `data/` | `dungeons.ts` (5 dungeon), `enemies.ts` (18 düşman, 5 boss), `items.ts` (21 taban tip, 10 affix) |
| `village.ts`, `companions.ts`, `prestige.ts` | Faz 4/6/8 yer tutucuları |

## Seçilen sayılar
- **Kahraman** (başlangıç tüm statlar 5, Kısa Kılıç takılı):
  - maxHp = 40 + 10·VIT + 6·(sv-1) + ekipman HP → başlangıç 90
  - saldırı = 2·STR + (sv-1) + ekipman saldırı → başlangıç 14
  - saldırı hızı = 1.0·(1 + 0.01·AGI + %affix) → 1.05/sn
  - kritik = 0.05 + 0.005·AGI + %affix (max %75), kritik çarpanı 1.5
  - zırh = ekipman; XP çarpanı 1 + 0.01·INT + %affix; altın çarpanı 1 + %affix
  - XP eğrisi floor(50·sv^1.6), seviye başı 3 stat puanı; seviye atlayınca maxHp artışı kadar HP eklenir.
- **Savaş**: hasar = max(1, atk·U(0.9,1.1) − zırh·0.5), kritikte ·1.5, tam sayıya yuvarlanır.
  Parti en düşük HP'li düşmana, düşmanlar öndeki parti üyesine. Dalga başında kahraman zamanlayıcısı
  yarım aralık, düşmanlarınki aralığın %60-100'ü. Büyük dt'de birim birden çok kez saldırabilir.
- **Dinlenme**: dalgalar arası en az 1.5 sn; HP < %70 ise iyileşene kadar beklenir. Regen %2 maxHp/sn
  (köyde, dinlenirken, iyileşirken; savaşta yok). Dungeon girişinde 1 sn bekleme.
- **Dungeon**: 9 normal + 1 boss dalgası. Dalga boyutu 1 + floor((dalga-1)/3) (+%30 şansla +1), max 4.
  Düşman seçimi ağırlık + `minWave`. Boss yenilince bestCleared güncellenir, zorluk +1, dalga 1 (sonsuz).
  Düşman hp/atk ·1.15^(z-1), zırh ·(1 + 0.5·(ölçek-1)). Altın/XP ödülü ·1.12^(z-1).
- **Kilitler**: dungeon N+1, dungeon N'nin zorluk 3'ü **temizlenince** (bestCleared ≥ 3) açılır.
  Başlangıç zorluğu 1..(bestCleared+1) seçilebilir.
- **Loot**: eşya düşme şansı normal %8; boss 1 garanti + %50 ikinci, boss nadirliği zorluk+5 ile hesaplanır.
  Hammadde (dungeon özel) normal %15 → 1 adet, boss 3-5. ilvl = dungeon baseLevel (0/6/12/18/24) + zorluk.
  Nadirlik ağırlıkları: w0 = 60/(1+0.05t), wi = taban·(1+0.1·t·i), t = zorluk-1 (z=1'de birebir 60/25/10/4/1).
  Taban stat ·(1 + 0.25·(ilvl-1))·[1, 1.1, 1.25, 1.4, 1.6]. Affix değeri (base + perLevel·ilvl)·U(0.8,1.2),
  aynı affix tekrar etmez. Satış = floor((3 + 2·ilvl)·[1,2,4,8,16]·(1 + 0.1·upgrade)).
- **Ölüm**: taşınan eşya + hammadde kaybolur, altın/XP korunur. İyileşme 30 sn + 5 sn·seviye.
  Süre bitince HP dolar; "otomatik tekrar gir" açıksa (varsayılan açık) son seçilen dungeon/zorluğa dönülür.
- **Güvenli aktarma**: dalga 3, 6, 9 temizlenince ve boss yenilince. Geri çekilmek de taşınanı aktarır.
  Envanter (40) doluysa fazla eşyalar otomatik satılır (`itemsAutoSold`).
- **Offline**: 1 sn adımlı catch-up, 8 sa limit (`offlineCapMs`, Hazine için kanca).

## Genel API (özet)
- `newGame(seed, now)`, `step(state, dtMs, sink?)`, `catchUp(state, elapsedMs, {stepMs, capMs, sink}) → ProgressSummary`
- `actions.enterDungeon/retreat/equip/unequip/sell/sellAllUpTo/allocateStat/toggleAutoReenter` → `{ok} | {ok:false, reason}`
- `EventBus`: `emit`, `on(fn) → unsubscribe`, `recent()`, `since(seq)`; olaylar: hit, kill, loot, material,
  levelUp, waveStart, waveCleared, dungeonCleared, secured, heroDeath, heroRecovered, runStart, runEnd, unlock.
- `serialize(state, savedAt)`, `deserialize(json, migrations?)`, `SAVE_VERSION`, `MIGRATIONS`.
- `derivedStats(hero)`, `xpToNext(level)`, `formatNumber(n)`.

## Testler (76 test, ~1 sn)
rng determinizmi/dağılımı, XP eğrisi + çoklu seviye, stat türetme (ekipman/affix dahil), hasar formülü
ve kritik oranı, hedef seçimi, savaş: sv1 kahraman fare dalgasını ve ilk 3 dalgayı yener, zorluk 30 boss'una
yenilir; regen; dinlenme eşiği; dungeon verisi tutarlılığı; dalga boyutları; kilitler; zorluk seçimi;
boss temizleme; her 3 dalgada aktarma; ölümde taşınan loot kaybı/güvendekinin korunması/iyileşme süresi;
otomatik tekrar giriş açık/kapalı; geri çekilme; envanter taşması; loot nadirlik dağılımı (z=1 GDD ile
uyumlu, zorlukla üst nadirliğe kayma); eşya yapısı; satış değeri; birebir determinizm; EventBus'ın sonucu
değiştirmemesi; catchUp(1 sn) ≈ 100 ms adım (6 seed, 1 saat, ±%20-25); 8 sa limit;
**8 saatlik catch-up ≈ 25-60 ms**; denge (1 saatte sv ≥ 5 ve Goblin Mağarası açık); kayıt gidiş-dönüş,
yükleme sonrası aynı devam, migration zinciri, hatalı kayıtlar; format; GameController döngüsü
(gizliyken interval yok, catch-up, offline özet, bozuk kayıt, UI bildirim sıklığı).

## Denge gözlemi (otomatik oyuncu ile, seed 42)
1 sa: sv 12, Mahzen zorluk 14; 4 sa: sv 29, zorluk 22'de duvar (köy/yeni dungeon gerekecek). 1. dungeon
ilk dakikalarda boss'ta birkaç kez ölüm → seviye atlayıp geçme döngüsü oynanabilir.
