import type { MaterialId } from '../types';

export interface DungeonDef {
  id: string;
  /** 1..5 sıra */
  index: number;
  name: string;
  /** eşya seviyesi = baseLevel + zorluk */
  baseLevel: number;
  /** Bu dungeon, verilen dungeon'ın `difficulty` zorluğu temizlenince açılır. null = başlangıçta açık */
  unlock: { dungeonId: string; difficulty: number } | null;
  enemies: readonly string[];
  boss: string;
  material: MaterialId;
  /** Boss'tan önceki normal dalga sayısı (GDD: 9) */
  normalWaves: number;
  /** Rendering için tema ipucu (renderer ajanı kullanır) */
  theme: string;
}

export const DUNGEONS: readonly DungeonDef[] = [
  {
    id: 'cellar', index: 1, name: 'Terk Edilmiş Mahzen', baseLevel: 0, unlock: null,
    enemies: ['rat', 'skeleton'], boss: 'cryptWarden', material: 'bone', normalWaves: 9, theme: 'cellar',
  },
  {
    id: 'goblinCave', index: 2, name: 'Goblin Mağarası', baseLevel: 6, unlock: { dungeonId: 'cellar', difficulty: 3 },
    enemies: ['goblin', 'goblinArcher', 'wolf'], boss: 'goblinChief', material: 'ironOre', normalWaves: 9, theme: 'cave',
  },
  {
    id: 'cursedGraveyard', index: 3, name: 'Lanetli Mezarlık', baseLevel: 12, unlock: { dungeonId: 'goblinCave', difficulty: 3 },
    enemies: ['zombie', 'ghost', 'necromancer'], boss: 'lich', material: 'soulEssence', normalWaves: 9, theme: 'graveyard',
  },
  {
    id: 'banditKeep', index: 4, name: 'Haydut Kalesi', baseLevel: 18, unlock: { dungeonId: 'cursedGraveyard', difficulty: 3 },
    enemies: ['bandit', 'knight', 'crossbowman'], boss: 'banditLord', material: 'steel', normalWaves: 9, theme: 'keep',
  },
  {
    id: 'dragonLair', index: 5, name: 'Ejderha İni', baseLevel: 24, unlock: { dungeonId: 'banditKeep', difficulty: 3 },
    enemies: ['dragonWhelp', 'kobold'], boss: 'dragon', material: 'dragonScale', normalWaves: 9, theme: 'lair',
  },
];

export const DUNGEON_BY_ID: Readonly<Record<string, DungeonDef>> = Object.fromEntries(
  DUNGEONS.map((d) => [d.id, d]),
);
