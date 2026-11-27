const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/**
 * Büyük sayı gösterimi: 999 -> "999", 1234 -> "1.23K", 4_500_000 -> "4.5M".
 * 3 anlamlı basamak; sondaki sıfırlar atılır. Çok büyükse bilimsel gösterim.
 */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '-∞' : 'NaN';
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a < 1000) {
    const s = a < 10 && a % 1 !== 0 ? a.toFixed(1) : Math.floor(a).toString();
    return sign + trimZeros(s);
  }
  const tier = Math.floor(Math.log10(a) / 3);
  if (tier >= SUFFIXES.length) return sign + a.toExponential(2).replace('e+', 'e');
  const scaled = a / Math.pow(1000, tier);
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  // Aşağı yuvarla: 1.239K -> "1.23K" (oyuncuya fazla göstermemek için)
  const f = Math.pow(10, digits);
  const v = Math.floor(scaled * f + 1e-9) / f;
  return sign + trimZeros(v.toFixed(digits)) + SUFFIXES[tier];
}

function trimZeros(s: string): string {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

/** ms -> "1s 05dk" / "4dk 10sn" / "12sn" */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}sa ${String(m).padStart(2, '0')}dk`;
  if (m > 0) return `${m}dk ${String(s).padStart(2, '0')}sn`;
  return `${s}sn`;
}
