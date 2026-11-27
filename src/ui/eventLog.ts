/**
 * Olay günlüğü: EventBus'tan anlamlı olayları (vuruşlar hariç) Türkçe metne çevirip
 * küçük bir halka tamponda tutar. UI yalnızca controller bildiriminde (≤4/sn) okur.
 */
import { ENEMY_BY_ID, getDungeon, isBossWave, itemName, MATERIAL_NAMES, RARITY_NAMES, type EventBus, type MaterialId, type SequencedEvent } from '../core';

export type LogTone = 'info' | 'good' | 'bad' | 'loot' | 'gold';

export interface LogEntry {
  seq: number;
  /** Duvar saati (ms) */
  at: number;
  text: string;
  tone: LogTone;
  /** loot için nadirlik */
  rarity?: number;
}

export function eventToLog(e: SequencedEvent): Omit<LogEntry, 'seq' | 'at'> | null {
  switch (e.type) {
    case 'kill':
      return e.boss
        ? { text: `${ENEMY_BY_ID[e.defId]?.name ?? e.defId} yenildi! (+${e.gold} altın, +${e.xp} XP)`, tone: 'good' }
        : null;
    case 'loot':
      return { text: `${itemName(e.item)} bulundu [${RARITY_NAMES[e.item.rarity]}]`, tone: 'loot', rarity: e.item.rarity };
    case 'material':
      return { text: `+${e.amount} ${MATERIAL_NAMES[e.material as MaterialId] ?? e.material}`, tone: 'info' };
    case 'levelUp':
      return { text: `Seviye atladın: ${e.level}!`, tone: 'gold' };
    case 'waveStart':
      return isBossWave(getDungeon(e.dungeonId), e.wave) ? { text: `Boss dalgası! (zorluk ${e.difficulty})`, tone: 'bad' } : null;
    case 'dungeonCleared':
      return { text: `${getDungeon(e.dungeonId).name} temizlendi — zorluk ${e.difficulty}`, tone: 'gold' };
    case 'secured':
      return e.items > 0 || e.autoSold > 0
        ? { text: `Loot köye aktarıldı: ${e.items} eşya${e.autoSold ? ` (${e.autoSold} envanter dolu, satıldı)` : ''}`, tone: 'good' }
        : null;
    case 'heroDeath':
      return { text: `Kahraman düştü! ${e.lostItems} taşınan eşya kayboldu`, tone: 'bad' };
    case 'heroRecovered':
      return { text: 'Kahraman iyileşti', tone: 'good' };
    case 'runStart':
      return { text: `${getDungeon(e.dungeonId).name} — zorluk ${e.difficulty} başladı`, tone: 'info' };
    case 'runEnd':
      return e.reason === 'retreat' ? { text: 'Geri çekildin, loot güvende', tone: 'info' } : null;
    case 'unlock':
      return { text: `Yeni dungeon açıldı: ${getDungeon(e.dungeonId).name}`, tone: 'gold' };
    default:
      return null;
  }
}

export class EventLogStore {
  private readonly entries: LogEntry[] = [];
  private version = 0;
  /** Son ölümde kaybolan eşya sayısı (ölüm ekranı için) */
  lastLostItems = 0;

  constructor(
    bus: EventBus,
    private readonly capacity = 80,
    private readonly now: () => number = () => Date.now(),
  ) {
    bus.on((e) => this.push(e));
  }

  push(e: SequencedEvent): void {
    if (e.type === 'heroDeath') this.lastLostItems = e.lostItems;
    const l = eventToLog(e);
    if (!l) return;
    this.entries.push({ ...l, seq: e.seq, at: this.now() });
    if (this.entries.length > this.capacity) this.entries.splice(0, this.entries.length - this.capacity);
    this.version++;
  }

  get rev(): number {
    return this.version;
  }

  /** Yeniden eskiye */
  list(): readonly LogEntry[] {
    return this.entries.slice().reverse();
  }
}
