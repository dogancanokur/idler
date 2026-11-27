import { createRng, type RngState } from './rng';
import {
  emptyMaterials,
  type CombatStats,
  type Item,
  type Materials,
  type Slot,
  type StatKey,
} from './types';
import { DUNGEONS } from './data/dungeons';
import { derivedStats } from './hero';

export interface Hero {
  name: string;
  level: number;
  /** Mevcut seviyedeki XP (xpToNext(level)'e ulaşınca seviye atlar) */
  xp: number;
  statPoints: number;
  /** Oyuncunun dağıttığı taban statlar (ekipman hariç) */
  stats: Record<StatKey, number>;
  hp: number;
  equipment: Record<Slot, Item | null>;
  /** Türetilmiş stat önbelleği için revizyon; stat/ekipman değişince artırılır. */
  rev: number;
}

export interface Enemy extends CombatStats {
  uid: number;
  defId: string;
  hp: number;
  boss: boolean;
  /** Sonraki saldırıya kalan ms */
  timer: number;
}

/**
 * idle       — köyde, dungeon'da değil
 * fighting   — dalga ile savaşta
 * resting    — dalgalar arası (yürüme + HP eşiğine kadar dinlenme)
 * recovering — kahraman öldü, köyde iyileşme süresi bekliyor
 */
export type RunPhase = 'idle' | 'fighting' | 'resting' | 'recovering';

export interface CarriedLoot {
  items: Item[];
  materials: Materials;
}

export interface RunState {
  phase: RunPhase;
  dungeonId: string | null;
  /** Şu anki zorluk (boss yenilince +1) */
  difficulty: number;
  /** 1..(normalWaves+1); son dalga boss */
  wave: number;
  enemies: Enemy[];
  /** Kahramanın sonraki saldırısına kalan ms */
  heroTimer: number;
  /** resting: minimum bekleme; recovering: kalan iyileşme süresi (ms) */
  phaseTimer: number;
  /** recovering başlarken toplam süre (UI ilerleme çubuğu için) */
  phaseDuration: number;
  /** Henüz köye aktarılmamış (ölünce kaybolacak) loot */
  carried: CarriedLoot;
  /** Bu koşuda temizlenen dalga sayısı (güvenli aktarma sayacı için) */
  wavesThisRun: number;
}

export interface DungeonProgress {
  unlocked: boolean;
  /** Boss'u yenilmiş en yüksek zorluk (0 = hiç) */
  bestCleared: number;
  clears: number;
}

export interface LifetimeStats {
  goldEarned: number;
  xpEarned: number;
  kills: number;
  bossKills: number;
  wavesCleared: number;
  deaths: number;
  itemsFound: number;
  itemsLost: number;
  itemsAutoSold: number;
  levelUps: number;
}

export interface Settings {
  /** Ölüm sonrası iyileşme bitince son dungeon'a otomatik dön */
  autoReenter: boolean;
}

// ---- Sonraki fazlar için yer tutucular (Faz 4, 6, 8) ----
export interface VillageState {
  /** Faz 4: slot -> bina */
  buildings: Array<{ slot: number; buildingId: string; level: number }>;
}
export interface CompanionsState {
  /** Faz 6 */
  roster: Array<{ id: number; classId: string; level: number; xp: number; rescuesLeft: number; injuredMs: number }>;
  party: number[];
}
export interface PrestigeState {
  /** Faz 8: Şan puanı */
  glory: number;
  totalGlory: number;
  migrations: number;
  upgrades: Record<string, number>;
}

export interface GameState {
  rng: RngState;
  nextUid: number;
  /** Toplam simüle edilen süre (ms) */
  simTime: number;
  /** Son aktif anın duvar saati (ms); offline süre hesabı için platform katmanı yazar. */
  lastActiveAt: number;
  hero: Hero;
  /** Köydeki (güvende) eşyalar; kapasite INVENTORY_CAP */
  inventory: Item[];
  gold: number;
  /** Köydeki (güvende) hammaddeler */
  materials: Materials;
  run: RunState;
  dungeons: Record<string, DungeonProgress>;
  /** Otomatik tekrar giriş için son seçim */
  lastDungeon: { id: string; difficulty: number } | null;
  settings: Settings;
  stats: LifetimeStats;
  village: VillageState;
  companions: CompanionsState;
  prestige: PrestigeState;
}

export const INVENTORY_CAP = 40;

export function emptyRun(): RunState {
  return {
    phase: 'idle',
    dungeonId: null,
    difficulty: 1,
    wave: 0,
    enemies: [],
    heroTimer: 0,
    phaseTimer: 0,
    phaseDuration: 0,
    carried: { items: [], materials: emptyMaterials() },
    wavesThisRun: 0,
  };
}

export function newHero(): Hero {
  return {
    name: 'Kahraman',
    level: 1,
    xp: 0,
    statPoints: 0,
    stats: { str: 5, agi: 5, vit: 5, int: 5 },
    hp: 0, // newGame içinde maxHp'ye ayarlanır
    equipment: {
      weapon: null,
      helmet: null,
      armor: null,
      gloves: null,
      boots: null,
      ring: null,
      amulet: null,
    },
    rev: 0,
  };
}

export function newGame(seed: number = 12345, now: number = 0): GameState {
  const dungeons: Record<string, DungeonProgress> = {};
  for (const d of DUNGEONS) dungeons[d.id] = { unlocked: d.unlock === null, bestCleared: 0, clears: 0 };
  const state: GameState = {
    rng: createRng(seed),
    nextUid: 1,
    simTime: 0,
    lastActiveAt: now,
    hero: newHero(),
    inventory: [],
    gold: 0,
    materials: emptyMaterials(),
    run: emptyRun(),
    dungeons,
    lastDungeon: null,
    settings: { autoReenter: true },
    stats: {
      goldEarned: 0,
      xpEarned: 0,
      kills: 0,
      bossKills: 0,
      wavesCleared: 0,
      deaths: 0,
      itemsFound: 0,
      itemsLost: 0,
      itemsAutoSold: 0,
      levelUps: 0,
    },
    village: { buildings: [] },
    companions: { roster: [], party: [] },
    prestige: { glory: 0, totalGlory: 0, migrations: 0, upgrades: {} },
  };
  // Başlangıç silahı: sıradan Kısa Kılıç (ilvl 1)
  state.hero.equipment.weapon = {
    uid: state.nextUid++,
    baseId: 'shortSword',
    slot: 'weapon',
    rarity: 0,
    ilvl: 1,
    attack: 4,
    armor: 0,
    hp: 0,
    affixes: [],
    upgrade: 0,
  };
  state.hero.hp = derivedStats(state.hero).maxHp;
  return state;
}
