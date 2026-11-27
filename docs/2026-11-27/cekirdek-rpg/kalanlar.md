# Çekirdek RPG (Faz 2) — Kalanlar

## Denge
- [ ] Sadece Mahzen dengelendi; Goblin Mağarası ve sonrası düşman değerleri kaba tahmin (Faz 7).
- [ ] İlerleme hızı ilk saatte hızlı olabilir (1 sa ≈ sv 12, zorluk 14); oynanarak ayarlanmalı.
- [ ] Ölüm sonrası otomatik tekrar giriş, oyuncunun seçtiği başlangıç zorluğuna döner (çoğunlukla 1) →
      ilvl düşük eşyalar birikiyor. Alternatif: ulaşılan zorluk −N'den başlamak. Kullanıcıya sorulmalı.
- [ ] Geri çekilme her an taşınan loot'u güvenceye alıyor (savaş ortasında da). Ceza gerekir mi? Kararlaştırılmalı.
- [ ] Envanter doluyken otomatik satış GDD'de yok; tasarım kararı olarak eklendi, onaylatılmalı.
- [ ] "Mahzen zorluk 3" kilidi "zorluk 3 temizlenince" olarak yorumlandı; onaylatılmalı.
- [ ] Dinlenme eşiği (%70 HP) ve dalga arası 1.5 sn GDD'de yok; eklendi.
- [ ] INT'in yetenek hasarı etkisi (`skillPower`) hesaplanıyor ama yetenek sistemi yok.

## Özellik eksikleri (sonraki fazlar)
- [ ] Köy (Faz 4): `village.ts` boş; odun/taş pasif üretimi, bina maliyetleri, Şifahane iyileşme kısaltması,
      Hazine offline limiti (`offlineCapMs` kancası hazır), Demirci güçlendirme (`item.upgrade` alanı hazır).
- [ ] Yoldaşlar (Faz 6): `buildParty` şu an sadece kahraman; `combatTick` çoklu parti üyesini destekliyor.
      Yaralı/kurtarma hakkı kuralları, XP paylaşımı (%50).
- [ ] Prestige (Faz 8): sadece `gloryFor` formülü var.
- [ ] Eşya karşılaştırma (takılıya göre +/-) ve eşya kilitleme (yanlışlıkla satmayı önleme).
- [ ] Ekipmanda seviye gereksinimi yok.
- [ ] Catch-up sırasında olay yayılmıyor (sadece özet); renderer gerekirse son olayları özetten üretmeli.
- [ ] `catchUp` 1 sn adımda kahraman ilk saldırı avantajı nedeniyle 100 ms'ye göre biraz farklı sonuç
      verir (testte ±%20-25 tolerans); gerekirse savaşta alt adımlara bölünebilir.
- [ ] Kayıt göçleri: şu an sürüm 1, `MIGRATIONS` boş. Şema değişince göç eklenmeli.
