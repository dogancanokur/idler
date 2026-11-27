/** Sağ panel sekmeleri: Envanter, Dungeon, Olaylar, Köy (yakında). */
import { useState } from 'preact/hooks';
import type { GameController } from '../app/GameController';
import {
  DUNGEON_BY_ID,
  DUNGEONS,
  formatNumber,
  getDungeon,
  INVENTORY_CAP,
  isDungeonUnlocked,
  maxStartDifficulty,
  RARITY_NAMES,
  sellValue,
  SLOTS,
  type GameState,
  type Item,
} from '../core';
import type { AssetManifest } from '../render/manifest';
import type { EventLogStore } from './eventLog';
import { ItemCell, type SetTip } from './widgets';

// ---------------------------------------------------------------------------
// Envanter

type SortKey = 'yeni' | 'nadirlik' | 'slot';

function sortItems(items: readonly Item[], key: SortKey): Item[] {
  const a = items.slice();
  if (key === 'nadirlik') a.sort((x, y) => y.rarity - x.rarity || y.ilvl - x.ilvl);
  else if (key === 'slot') a.sort((x, y) => SLOTS.indexOf(x.slot) - SLOTS.indexOf(y.slot) || y.rarity - x.rarity);
  else a.reverse();
  return a;
}

export function InventoryTab({ c, s, manifest, setTip }: { c: GameController; s: GameState; manifest: AssetManifest | null; setTip: SetTip }) {
  const [sort, setSort] = useState<SortKey>('yeni');
  const items = sortItems(s.inventory, sort);
  const cells = [];
  for (const it of items)
    cells.push(
      <ItemCell
        key={it.uid}
        item={it}
        hero={s.hero}
        manifest={manifest}
        setTip={setTip}
        onClick={(shift) => (shift ? c.actions.sell(it.uid) : c.actions.equip(it.uid))}
        onSell={() => c.actions.sell(it.uid)}
      />,
    );
  for (let i = items.length; i < INVENTORY_CAP; i++) cells.push(<div key={`e${i}`} class="cell empty" />);
  const commonValue = s.inventory.filter((i) => i.rarity === 0).reduce((t, i) => t + sellValue(i), 0);
  const full = s.inventory.length >= INVENTORY_CAP;
  return (
    <div class="tab-body inv-tab" data-testid="inventory">
      <div class="inv-head">
        <span class={`inv-count ${full ? 'full' : ''}`}>
          {s.inventory.length} / {INVENTORY_CAP}
        </span>
        <label class="inv-sort">
          Sırala
          <select value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as SortKey)}>
            <option value="yeni">En yeni</option>
            <option value="nadirlik">Nadirlik</option>
            <option value="slot">Slot</option>
          </select>
        </label>
      </div>
      {full && <div class="note warn">Envanter dolu — yeni eşyalar otomatik satılır.</div>}
      <div class="inv-grid">{cells}</div>
      <div class="inv-actions">
        <button class="btn" disabled={commonValue === 0} onClick={() => c.actions.sellAllUpTo(0)}>
          Sıradanları sat {commonValue > 0 && <span class="muted">({formatNumber(commonValue)})</span>}
        </button>
        <button class="btn" disabled={!s.inventory.some((i) => i.rarity <= 1)} onClick={() => c.actions.sellAllUpTo(1)}>
          ≤ {RARITY_NAMES[1]} sat
        </button>
      </div>
      <p class="hint">Tıkla: tak · Shift+tık: sat · Üzerine gel: karşılaştır</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dungeon

function unlockText(id: string): string {
  const d = DUNGEON_BY_ID[id]!;
  if (!d.unlock) return '';
  return `${DUNGEON_BY_ID[d.unlock.dungeonId]!.name} zorluk ${d.unlock.difficulty} temizlenince açılır`;
}

export function DungeonTab({ c, s }: { c: GameController; s: GameState }) {
  const run = s.run;
  const [sel, setSel] = useState<string>(run.dungeonId ?? s.lastDungeon?.id ?? 'cellar');
  const [diffs, setDiffs] = useState<Record<string, number>>({});
  const [err, setErr] = useState<string | null>(null);
  const inRun = run.phase === 'fighting' || run.phase === 'resting';
  const handle = (r: { ok: boolean; reason?: string }) => setErr(!r.ok && r.reason ? r.reason : null);
  return (
    <div class="tab-body dungeon-tab" data-testid="dungeon-tab">
      <ul class="dg-list">
        {DUNGEONS.map((d) => {
          const p = s.dungeons[d.id]!;
          const unlocked = isDungeonUnlocked(s, d.id);
          const maxD = maxStartDifficulty(s, d.id);
          const diff = Math.min(diffs[d.id] ?? maxD, maxD);
          const active = run.dungeonId === d.id && inRun;
          const selected = sel === d.id;
          return (
            <li key={d.id} class={`dg ${unlocked ? '' : 'locked'} ${selected ? 'sel' : ''} ${active ? 'active' : ''} theme-${d.theme}`}>
              <button class="dg-head" disabled={!unlocked} onClick={() => setSel(d.id)}>
                <span class="dg-idx">{d.index}</span>
                <span class="dg-name">{d.name}</span>
                <span class="dg-meta">
                  {unlocked ? (p.bestCleared > 0 ? `En iyi: zorluk ${p.bestCleared}` : 'Henüz temizlenmedi') : 'Kilitli'}
                </span>
                {active && <span class="dg-live">içeride</span>}
              </button>
              {!unlocked && <div class="dg-lock">{unlockText(d.id)}</div>}
              {unlocked && selected && (
                <div class="dg-body">
                  <div class="dg-info">
                    Eşya seviyesi {d.baseLevel + diff} · Dalga 10 (boss) · Temizleme: {p.clears}
                  </div>
                  <div class="diff-row">
                    <span>Zorluk</span>
                    <button class="btn-sq" disabled={diff <= 1} onClick={() => setDiffs({ ...diffs, [d.id]: diff - 1 })} aria-label="Zorluk azalt">
                      −
                    </button>
                    <span class="diff-val" data-testid="diff-val">{diff}</span>
                    <button class="btn-sq" disabled={diff >= maxD} onClick={() => setDiffs({ ...diffs, [d.id]: diff + 1 })} aria-label="Zorluk artır">
                      +
                    </button>
                    <span class="muted">en fazla {maxD}</span>
                  </div>
                  <div class="dg-actions">
                    <button
                      class="btn primary"
                      data-testid="enter"
                      disabled={run.phase === 'recovering'}
                      onClick={() => handle(c.actions.enterDungeon(d.id, diff))}
                    >
                      {active ? 'Yeniden gir' : 'Gir'}
                    </button>
                    <button class="btn" disabled={!inRun} onClick={() => handle(c.actions.retreat())}>
                      Geri çekil
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {err && <div class="note warn">{err}</div>}
      <label class="toggle">
        <input type="checkbox" checked={s.settings.autoReenter} onChange={() => c.actions.toggleAutoReenter()} />
        <span>Otomatik tekrar gir (iyileşince son dungeon'a dön)</span>
      </label>
      {inRun && (
        <p class="hint">
          Şu an: {getDungeon(run.dungeonId!).name}, zorluk {run.difficulty}. Geri çekilmek taşınan loot'u güvenceye alır.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Olaylar

export function EventsTab({ log }: { log: EventLogStore }) {
  const list = log.list();
  return (
    <div class="tab-body events-tab">
      {list.length === 0 && <p class="hint">Henüz bir şey olmadı.</p>}
      <ul class="log">
        {list.map((e) => (
          <li key={e.seq} class={`log-${e.tone}${e.rarity !== undefined ? ` r${e.rarity}` : ''}`}>
            <time>{new Date(e.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
            <span>{e.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VillageTab() {
  return (
    <div class="tab-body village-tab">
      <div class="soon">
        <h3>Köy</h3>
        <p>Binalar, hammadde üretimi ve yoldaşlar yakında.</p>
        <p class="muted">Topladığın hammaddeler şimdiden köy deposunda birikiyor.</p>
      </div>
    </div>
  );
}
