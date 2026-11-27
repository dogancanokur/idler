/**
 * Eşya karşılaştırma: aday eşya takılsaydı kahramanın türetilmiş statları nasıl değişirdi.
 * Saf fonksiyonlar (DOM yok) — testlenebilir.
 */
import { computeDerived, type DerivedStats, type Hero, type Item } from '../core';

export interface StatDiff {
  key: keyof DerivedStats;
  label: string;
  before: number;
  after: number;
  diff: number;
  /** Gösterim biçimi */
  kind: 'int' | 'dec1' | 'dec2' | 'pct';
}

const ROWS: ReadonlyArray<Pick<StatDiff, 'key' | 'label' | 'kind'>> = [
  { key: 'attack', label: 'Saldırı', kind: 'dec1' },
  { key: 'maxHp', label: 'Max HP', kind: 'int' },
  { key: 'armor', label: 'Zırh', kind: 'dec1' },
  { key: 'attackSpeed', label: 'Saldırı hızı', kind: 'dec2' },
  { key: 'critChance', label: 'Kritik', kind: 'pct' },
  { key: 'str', label: 'Güç', kind: 'int' },
  { key: 'agi', label: 'Çeviklik', kind: 'int' },
  { key: 'vit', label: 'Dayanıklılık', kind: 'int' },
  { key: 'int', label: 'Zeka', kind: 'int' },
  { key: 'xpMult', label: 'XP çarpanı', kind: 'dec2' },
  { key: 'goldMult', label: 'Altın çarpanı', kind: 'dec2' },
];

const EPS = 1e-6;

/** Kahraman `item`'i (kendi slotuna) taksaydı stat farkları. Değişmeyenler listelenmez. */
export function compareWithEquipped(hero: Hero, item: Item): StatDiff[] {
  const before = computeDerived(hero);
  const after = computeDerived({ ...hero, equipment: { ...hero.equipment, [item.slot]: item } });
  const out: StatDiff[] = [];
  for (const r of ROWS) {
    const b = before[r.key] as number;
    const a = after[r.key] as number;
    const d = a - b;
    if (Math.abs(d) > EPS) out.push({ ...r, before: b, after: a, diff: d });
  }
  return out;
}

/** Fark metni: "+3.5", "-2", "+%1.5" */
export function formatDiff(d: StatDiff): string {
  const sign = d.diff > 0 ? '+' : '−';
  const v = Math.abs(d.diff);
  switch (d.kind) {
    case 'int':
      return `${sign}${Math.round(v)}`;
    case 'dec1':
      return `${sign}${v.toFixed(1)}`;
    case 'dec2':
      return `${sign}${v.toFixed(2)}`;
    case 'pct':
      return `${sign}%${(v * 100).toFixed(1)}`;
  }
}

/** Toplam "daha iyi mi" kabaca: saldırı + HP/5 + zırh*2 farkı (ikon üzerindeki ok için). */
export function upgradeScore(diffs: readonly StatDiff[]): number {
  let s = 0;
  for (const d of diffs) {
    if (d.key === 'attack') s += d.diff;
    else if (d.key === 'maxHp') s += d.diff / 5;
    else if (d.key === 'armor') s += d.diff * 2;
    else if (d.key === 'attackSpeed') s += d.diff * 20;
    else if (d.key === 'critChance') s += d.diff * 60;
  }
  return s;
}
