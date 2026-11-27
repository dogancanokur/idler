export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  attack: number;
  armor: number;
  /** saldırı / sn */
  attackSpeed: number;
  critChance: number;
  xp: number;
  gold: number;
  /** Normal dalgalarda seçim ağırlığı */
  weight: number;
  /** Bu düşman en erken hangi dalgada çıkar */
  minWave: number;
  boss?: boolean;
}

/**
 * Değerler zorluk 1 içindir; `1.15 ^ (zorluk - 1)` ile ölçeklenir (dungeon.ts).
 * Sadece Mahzen (1. dungeon) dengelenmiştir; diğerleri kaba tahmindir (Faz 7).
 */
export const ENEMIES: readonly EnemyDef[] = [
  // 1 — Terk Edilmiş Mahzen (dengeli)
  { id: 'rat', name: 'Fare', hp: 16, attack: 3, armor: 0, attackSpeed: 1.0, critChance: 0.02, xp: 3, gold: 1, weight: 3, minWave: 1 },
  { id: 'skeleton', name: 'İskelet', hp: 30, attack: 5, armor: 2, attackSpeed: 0.8, critChance: 0.03, xp: 6, gold: 3, weight: 2, minWave: 2 },
  { id: 'cryptWarden', name: 'Mahzen Bekçisi', hp: 220, attack: 9, armor: 3, attackSpeed: 0.7, critChance: 0.05, xp: 50, gold: 30, weight: 0, minWave: 10, boss: true },

  // 2 — Goblin Mağarası (kaba)
  { id: 'goblin', name: 'Goblin', hp: 40, attack: 8, armor: 3, attackSpeed: 1.0, critChance: 0.04, xp: 10, gold: 5, weight: 3, minWave: 1 },
  { id: 'goblinArcher', name: 'Goblin Okçu', hp: 28, attack: 11, armor: 1, attackSpeed: 0.9, critChance: 0.08, xp: 11, gold: 6, weight: 2, minWave: 2 },
  { id: 'wolf', name: 'Kurt', hp: 50, attack: 9, armor: 2, attackSpeed: 1.2, critChance: 0.05, xp: 12, gold: 4, weight: 2, minWave: 4 },
  { id: 'goblinChief', name: 'Goblin Şefi', hp: 500, attack: 18, armor: 6, attackSpeed: 0.8, critChance: 0.08, xp: 120, gold: 80, weight: 0, minWave: 10, boss: true },

  // 3 — Lanetli Mezarlık (kaba)
  { id: 'zombie', name: 'Zombi', hp: 110, attack: 15, armor: 6, attackSpeed: 0.6, critChance: 0.02, xp: 22, gold: 10, weight: 3, minWave: 1 },
  { id: 'ghost', name: 'Hayalet', hp: 60, attack: 20, armor: 10, attackSpeed: 1.0, critChance: 0.06, xp: 24, gold: 11, weight: 2, minWave: 2 },
  { id: 'necromancer', name: 'Nekromant', hp: 70, attack: 26, armor: 4, attackSpeed: 0.8, critChance: 0.1, xp: 30, gold: 15, weight: 1, minWave: 4 },
  { id: 'lich', name: 'Büyük Nekromant', hp: 1100, attack: 36, armor: 12, attackSpeed: 0.8, critChance: 0.1, xp: 260, gold: 180, weight: 0, minWave: 10, boss: true },

  // 4 — Haydut Kalesi (kaba)
  { id: 'bandit', name: 'Haydut', hp: 160, attack: 32, armor: 12, attackSpeed: 1.0, critChance: 0.08, xp: 45, gold: 25, weight: 3, minWave: 1 },
  { id: 'knight', name: 'Şövalye', hp: 280, attack: 30, armor: 24, attackSpeed: 0.7, critChance: 0.05, xp: 55, gold: 30, weight: 2, minWave: 3 },
  { id: 'crossbowman', name: 'Arbaletçi', hp: 130, attack: 46, armor: 8, attackSpeed: 0.7, critChance: 0.12, xp: 50, gold: 28, weight: 2, minWave: 2 },
  { id: 'banditLord', name: 'Haydut Lordu', hp: 2400, attack: 70, armor: 28, attackSpeed: 0.8, critChance: 0.1, xp: 550, gold: 400, weight: 0, minWave: 10, boss: true },

  // 5 — Ejderha İni (kaba)
  { id: 'dragonWhelp', name: 'Ejderha Yavrusu', hp: 380, attack: 70, armor: 26, attackSpeed: 0.9, critChance: 0.08, xp: 100, gold: 55, weight: 2, minWave: 2 },
  { id: 'kobold', name: 'Kobold', hp: 240, attack: 55, armor: 18, attackSpeed: 1.2, critChance: 0.06, xp: 80, gold: 45, weight: 3, minWave: 1 },
  { id: 'dragon', name: 'Ejderha', hp: 6000, attack: 140, armor: 50, attackSpeed: 0.6, critChance: 0.12, xp: 1400, gold: 1000, weight: 0, minWave: 10, boss: true },
];

export const ENEMY_BY_ID: Readonly<Record<string, EnemyDef>> = Object.fromEntries(
  ENEMIES.map((e) => [e.id, e]),
);
