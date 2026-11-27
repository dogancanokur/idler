/**
 * Seed'li, serileştirilebilir RNG (mulberry32).
 * Durum tek bir uint32; GameState içinde saklanır, böylece kayıt/yükleme sonrası
 * aynı sayı dizisi devam eder (offline catch-up = ön plan simülasyonu).
 */
export interface RngState {
  s: number;
}

export function createRng(seed: number): RngState {
  return { s: seed >>> 0 };
}

/** [0, 1) */
export function nextFloat(rng: RngState): number {
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** [min, max) */
export function range(rng: RngState, min: number, max: number): number {
  return min + (max - min) * nextFloat(rng);
}

/** [min, max] tam sayı */
export function int(rng: RngState, min: number, max: number): number {
  return min + Math.floor(nextFloat(rng) * (max - min + 1));
}

export function chance(rng: RngState, p: number): boolean {
  return nextFloat(rng) < p;
}

export function pick<T>(rng: RngState, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error('pick: boş dizi');
  return arr[Math.floor(nextFloat(rng) * arr.length)]!;
}

/** Ağırlıklı seçim; seçilen indeksi döndürür. */
export function weightedIndex(rng: RngState, weights: readonly number[]): number {
  let total = 0;
  for (const w of weights) total += w;
  let r = nextFloat(rng) * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]!;
    if (r < 0) return i;
  }
  return weights.length - 1;
}
