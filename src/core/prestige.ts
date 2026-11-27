/** Faz 8 (Krallığa Göç) yer tutucusu. */

/** GDD 10: floor(sqrt(toplam kazanılan altın / 10000)) */
export function gloryFor(totalGoldEarned: number): number {
  return Math.floor(Math.sqrt(Math.max(0, totalGoldEarned) / 10000));
}
