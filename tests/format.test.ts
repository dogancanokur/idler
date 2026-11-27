import { describe, expect, it } from 'vitest';
import { formatDuration, formatNumber } from '../src/core';

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [7, '7'],
    [2.5, '2.5'],
    [999, '999'],
    [1000, '1K'],
    [1234, '1.23K'],
    [12_345, '12.3K'],
    [123_456, '123K'],
    [999_999, '999K'],
    [1_000_000, '1M'],
    [4_500_000, '4.5M'],
    [7_800_000_000, '7.8B'],
    [1.5e12, '1.5T'],
    [-1234, '-1.23K'],
  ])('%d -> %s', (n, s) => {
    expect(formatNumber(n)).toBe(s);
  });

  it('çok büyük sayılar bilimsel gösterim', () => {
    expect(formatNumber(1e300)).toBe('1.00e300');
    expect(formatNumber(Infinity)).toBe('∞');
  });

  it('formatDuration', () => {
    expect(formatDuration(5_000)).toBe('5sn');
    expect(formatDuration(65_000)).toBe('1dk 05sn');
    expect(formatDuration(8 * 3_600_000 + 60_000)).toBe('8sa 01dk');
  });
});
