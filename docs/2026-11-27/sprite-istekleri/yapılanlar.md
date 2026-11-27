# Sprite İstekleri — Yapılanlar

`docs/codex/` altına Codex (GPT) için 9 istek dosyası yazıldı:
`README.md, 00-genel-kurallar.md, 01-kahraman.md, 02-yoldaslar.md, 03-dusmanlar.md, 04-zemin-ve-dungeon.md, 05-koy-binalari.md, 06-esya-ikonlari.md, 07-arayuz.md`

Kararlar:
- Sprite sheet: her animasyon 4 yön satırı kaplar (SE, SW, NE, NW). JSON'daki `row`, animasyonun ilk (SE) satırıdır. JSON'da ayrıca `directions`, `anchor`, `hitFrame` alanları var.
- Düşmanlar 2 yön (SE, SW), kahraman ve yoldaşlar 4 yön.
- Boss'lar: `iskelet_boss`, `goblin_boss`, `nekromant`, `sovalye_boss` 96x96 kare, `ejderha` 128x128 kare.
- Anchor noktaları: karakter (32,60), zemin karosu (32,16), duvar ve dekor (32,48), bina (64,127).
- 21 taban eşya tipi önerildi (slot başına 3). Nadirlik ikonda değil, UI çerçevesinde gösterilir.
- Toplam kabaca: 55 dungeon PNG, 30 köy PNG, 31 ikon, 25 UI PNG, 17 düşman sheet'i.
- Öncelik: kahraman → Mahzen düşmanları ve zemini → köy temel → UI/ikon → yoldaşlar → diğer dungeon'lar → bina aşama 2-3.
