import type { Item } from './types';

/**
 * Renderer/UI'ın animasyon için tükettiği oyun olayları.
 * Serileştirilmez; offline catch-up sırasında genelde sink verilmez (özet yeterli).
 */
export type GameEvent =
  | { type: 'hit'; source: string; target: string; damage: number; crit: boolean; targetHp: number }
  | { type: 'kill'; target: string; defId: string; boss: boolean; gold: number; xp: number }
  | { type: 'loot'; item: Item }
  | { type: 'material'; material: string; amount: number }
  | { type: 'levelUp'; level: number }
  | { type: 'waveStart'; dungeonId: string; difficulty: number; wave: number; enemies: string[] }
  | { type: 'waveCleared'; dungeonId: string; difficulty: number; wave: number }
  | { type: 'dungeonCleared'; dungeonId: string; difficulty: number }
  | { type: 'secured'; items: number; autoSold: number }
  | { type: 'heroDeath'; lostItems: number; recoveryMs: number }
  | { type: 'heroRecovered' }
  | { type: 'runStart'; dungeonId: string; difficulty: number }
  | { type: 'runEnd'; reason: 'retreat' | 'death' }
  | { type: 'unlock'; dungeonId: string };

export type GameEventType = GameEvent['type'];

/** Olay + sıra numarası (renderer `since(seq)` ile yalnızca yenileri okuyabilir). */
export type SequencedEvent = GameEvent & { seq: number };

export interface EventSink {
  emit(e: GameEvent): void;
}

export type EventListener = (e: SequencedEvent) => void;

/**
 * Sabit boyutlu halka tampon + dinleyiciler.
 * - `on(fn)`: anlık abonelik (unsubscribe döndürür)
 * - `recent()`: son N olay (eskiden yeniye)
 * - `since(seq)`: seq'den sonraki olaylar (polling yapan renderer için)
 */
export class EventBus implements EventSink {
  private readonly buf: (SequencedEvent | undefined)[];
  private head = 0;
  private count = 0;
  private seq = 0;
  private readonly listeners = new Set<EventListener>();

  constructor(readonly capacity = 50) {
    this.buf = new Array(capacity);
  }

  emit(e: GameEvent): void {
    const se = { ...e, seq: ++this.seq } as SequencedEvent;
    this.buf[this.head] = se;
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
    for (const l of this.listeners) l(se);
  }

  on(fn: EventListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get lastSeq(): number {
    return this.seq;
  }

  recent(): SequencedEvent[] {
    const out: SequencedEvent[] = [];
    const start = (this.head - this.count + this.capacity) % this.capacity;
    for (let i = 0; i < this.count; i++) out.push(this.buf[(start + i) % this.capacity]!);
    return out;
  }

  since(seq: number): SequencedEvent[] {
    return this.recent().filter((e) => e.seq > seq);
  }

  clear(): void {
    this.buf.fill(undefined);
    this.head = 0;
    this.count = 0;
  }
}
