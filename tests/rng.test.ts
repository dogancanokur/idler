import { describe, expect, it } from 'vitest';
import { createRng, int, nextFloat, pick, weightedIndex } from '../src/core/rng';

describe('rng', () => {
  it('aynı seed aynı diziyi üretir', () => {
    const a = createRng(123);
    const b = createRng(123);
    const sa = Array.from({ length: 100 }, () => nextFloat(a));
    const sb = Array.from({ length: 100 }, () => nextFloat(b));
    expect(sa).toEqual(sb);
  });

  it('farklı seed farklı dizi', () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(nextFloat(a)).not.toEqual(nextFloat(b));
  });

  it('durum serileştirilip devam ettirilebilir', () => {
    const a = createRng(999);
    for (let i = 0; i < 10; i++) nextFloat(a);
    const copy = JSON.parse(JSON.stringify(a));
    expect(nextFloat(copy)).toEqual(nextFloat(a));
  });

  it('değer aralıkları', () => {
    const r = createRng(5);
    for (let i = 0; i < 10_000; i++) {
      const f = nextFloat(r);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
      const n = int(r, 3, 6);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
    expect(['a', 'b']).toContain(pick(r, ['a', 'b']));
  });

  it('dağılım yaklaşık düzgün ve ağırlıklı seçim', () => {
    const r = createRng(77);
    let sum = 0;
    const N = 50_000;
    for (let i = 0; i < N; i++) sum += nextFloat(r);
    expect(sum / N).toBeGreaterThan(0.49);
    expect(sum / N).toBeLessThan(0.51);
    const counts = [0, 0, 0];
    for (let i = 0; i < N; i++) counts[weightedIndex(r, [1, 2, 7])]!++;
    expect(counts[2]! / N).toBeCloseTo(0.7, 1);
    expect(counts[0]! / N).toBeCloseTo(0.1, 1);
  });
});
