/**
 * Minimal debug arayüzü (Faz 1-2). İzometrik sahne ve asıl UI Faz 3'te gelecek.
 * Controller en fazla ~4/sn bildirim gönderir; her bildirimde yeniden çizilir.
 */
import { useEffect, useState } from 'preact/hooks';
import type { GameController } from '../app/GameController';
import {
  affixText,
  derivedStats,
  DUNGEONS,
  ENEMY_BY_ID,
  formatDuration,
  formatNumber,
  INVENTORY_CAP,
  isBossWave,
  getDungeon,
  itemName,
  maxStartDifficulty,
  MATERIAL_IDS,
  MATERIAL_NAMES,
  RARITY_COLORS,
  RARITY_NAMES,
  sellValue,
  SLOT_NAMES,
  SLOTS,
  STAT_KEYS,
  STAT_NAMES,
  xpToNext,
  type GameState,
  type Item,
  type ProgressSummary,
  type SequencedEvent,
} from '../core';

type Ctl = GameController;

function useControllerVersion(c: Ctl): number {
  const [v, setV] = useState(0);
  useEffect(() => c.subscribe(() => setV((x) => x + 1)), [c]);
  return v;
}

export function DebugApp({ controller }: { controller: Ctl }) {
  useControllerVersion(controller);
  const s = controller.state;
  return (
    <div class="dbg">
      <header class="dbg-header">
        <h1>Idler <small>debug</small></h1>
        <div class="res">
          <span class="gold">Altın: {formatNumber(s.gold)}</span>
          {MATERIAL_IDS.filter((m) => s.materials[m] > 0).map((m) => (
            <span key={m}>
              {MATERIAL_NAMES[m]}: {formatNumber(s.materials[m])}
            </span>
          ))}
        </div>
        <div class="meta">
          tick: <span data-testid="ticks">{controller.ticks}</span>
          <button class="small" onClick={() => controller.save()}>Kaydet</button>
          <button
            class="small danger"
            onClick={() => {
              if (confirm('Kayıt silinip yeni oyun başlasın mı?')) controller.resetGame();
            }}
          >
            Sıfırla
          </button>
        </div>
      </header>
      {controller.loadError && <div class="warn">Kayıt yüklenemedi: {controller.loadError}</div>}
      <main class="cols">
        <section class="col">
          <HeroPanel c={controller} s={s} />
          <EventLog events={controller.bus.recent()} />
        </section>
        <section class="col">
          <DungeonPanel c={controller} s={s} />
        </section>
        <section class="col">
          <InventoryPanel c={controller} s={s} />
        </section>
      </main>
      {controller.pendingSummary && (
        <SummaryModal summary={controller.pendingSummary} onClose={() => controller.dismissSummary()} />
      )}
    </div>
  );
}

function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div class="bar" title={label}>
      <div class="fill" style={{ width: `${pct}%`, background: color }} />
      <span>{label}</span>
    </div>
  );
}

function HeroPanel({ c, s }: { c: Ctl; s: GameState }) {
  const h = s.hero;
  const d = derivedStats(h);
  const need = xpToNext(h.level);
  return (
    <div class="panel">
      <h2>{h.name} — Seviye {h.level}</h2>
      <Bar value={h.hp} max={d.maxHp} color="#b33" label={`HP ${Math.ceil(h.hp)} / ${d.maxHp}`} />
      <Bar value={h.xp} max={need} color="#a83" label={`XP ${formatNumber(h.xp)} / ${formatNumber(need)}`} />
      <table class="stats">
        <tbody>
          {STAT_KEYS.map((k) => (
            <tr key={k}>
              <td>{STAT_NAMES[k]}</td>
              <td>
                {h.stats[k]}
                {d[k] !== h.stats[k] && <span class="bonus"> ({d[k]})</span>}
              </td>
              <td>
                <button disabled={h.statPoints < 1} onClick={() => c.actions.allocateStat(k)}>+1</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div class="points">Dağıtılacak puan: <b>{h.statPoints}</b></div>
      <ul class="derived">
        <li>Saldırı: {d.attack.toFixed(1)}</li>
        <li>Saldırı hızı: {d.attackSpeed.toFixed(2)}/sn</li>
        <li>Zırh: {d.armor.toFixed(1)}</li>
        <li>Kritik: %{(d.critChance * 100).toFixed(1)} ×{d.critMult}</li>
        <li>XP çarpanı: ×{d.xpMult.toFixed(2)}</li>
        <li>Altın çarpanı: ×{d.goldMult.toFixed(2)}</li>
      </ul>
    </div>
  );
}

function DungeonPanel({ c, s }: { c: Ctl; s: GameState }) {
  const [sel, setSel] = useState('cellar');
  const [diff, setDiff] = useState(1);
  const run = s.run;
  const maxD = maxStartDifficulty(s, sel);
  const err = (r: { ok: boolean; reason?: string }) => {
    if (!r.ok && r.reason) alert(r.reason);
  };
  return (
    <div class="panel">
      <h2>Dungeon</h2>
      <ul class="dungeons">
        {DUNGEONS.map((d) => {
          const p = s.dungeons[d.id]!;
          return (
            <li key={d.id} class={sel === d.id ? 'sel' : ''}>
              <label>
                <input
                  type="radio"
                  name="dg"
                  checked={sel === d.id}
                  disabled={!p.unlocked}
                  onChange={() => {
                    setSel(d.id);
                    setDiff(maxStartDifficulty(s, d.id));
                  }}
                />
                {d.index}. {d.name} {p.unlocked ? `(en iyi: ${p.bestCleared})` : '(kilitli)'}
              </label>
            </li>
          );
        })}
      </ul>
      <div class="row">
        Zorluk:
        <input
          type="number"
          min={1}
          max={maxD}
          value={Math.min(diff, maxD)}
          onInput={(e) => setDiff(Math.max(1, Math.min(maxD, Number((e.target as HTMLInputElement).value) || 1)))}
        />
        <span class="muted">/ {maxD}</span>
      </div>
      <div class="row">
        <button data-testid="enter" disabled={run.phase === 'recovering'} onClick={() => err(c.actions.enterDungeon(sel, Math.min(diff, maxD)))}>
          Gir
        </button>
        <button disabled={run.phase !== 'fighting' && run.phase !== 'resting'} onClick={() => err(c.actions.retreat())}>
          Geri çekil
        </button>
        <label>
          <input type="checkbox" checked={s.settings.autoReenter} onChange={() => c.actions.toggleAutoReenter()} />
          Otomatik tekrar gir
        </label>
      </div>
      <RunView s={s} />
    </div>
  );
}

const PHASE_NAMES: Record<GameState['run']['phase'], string> = {
  idle: 'Köyde',
  fighting: 'Savaşıyor',
  resting: 'Dinleniyor / ilerliyor',
  recovering: 'İyileşiyor',
};

function RunView({ s }: { s: GameState }) {
  const run = s.run;
  if (run.phase === 'idle') return <div class="run muted">Köyde bekliyor. Bir dungeon seç.</div>;
  if (run.phase === 'recovering')
    return (
      <div class="run">
        <div class="phase">{PHASE_NAMES.recovering}</div>
        <Bar
          value={run.phaseDuration - run.phaseTimer}
          max={run.phaseDuration}
          color="#585"
          label={`Kalan: ${formatDuration(run.phaseTimer)}`}
        />
      </div>
    );
  const d = getDungeon(run.dungeonId!);
  const carriedMats = MATERIAL_IDS.filter((m) => run.carried.materials[m] > 0);
  return (
    <div class="run">
      <div class="phase">
        {PHASE_NAMES[run.phase]} — {d.name}
      </div>
      <div>
        Zorluk <b data-testid="difficulty">{run.difficulty}</b> · Dalga <b data-testid="wave">{run.wave}</b> / {d.normalWaves + 1}
        {isBossWave(d, run.wave) && <span class="boss"> BOSS</span>}
      </div>
      <ul class="enemies">
        {run.enemies.map((e) => (
          <li key={e.uid} class={e.hp <= 0 ? 'dead' : ''}>
            <Bar value={e.hp} max={e.maxHp} color={e.boss ? '#a3e' : '#c63'} label={`${ENEMY_BY_ID[e.defId]?.name ?? e.defId} ${Math.ceil(e.hp)}/${e.maxHp}`} />
          </li>
        ))}
      </ul>
      <div class="carried">
        Taşınan loot (ölürsen kaybolur): {run.carried.items.length} eşya
        {carriedMats.map((m) => `, ${MATERIAL_NAMES[m]} ${run.carried.materials[m]}`).join('')}
      </div>
    </div>
  );
}

function ItemLine({ it }: { it: Item }) {
  const parts: string[] = [];
  if (it.attack) parts.push(`Saldırı ${it.attack}`);
  if (it.armor) parts.push(`Zırh ${it.armor}`);
  if (it.hp) parts.push(`HP ${it.hp}`);
  return (
    <span class="item" title={RARITY_NAMES[it.rarity]}>
      <span style={{ color: RARITY_COLORS[it.rarity] }}>{itemName(it)}</span>
      <span class="muted"> ilvl {it.ilvl} · {SLOT_NAMES[it.slot]} · {parts.join(', ')}</span>
      {it.affixes.length > 0 && <span class="affix"> {it.affixes.map(affixText).join(', ')}</span>}
    </span>
  );
}

function InventoryPanel({ c, s }: { c: Ctl; s: GameState }) {
  return (
    <div class="panel">
      <h2>Ekipman</h2>
      <ul class="equip">
        {SLOTS.map((slot) => {
          const it = s.hero.equipment[slot];
          return (
            <li key={slot}>
              <b class="slot">{SLOT_NAMES[slot]}:</b>
              {it ? <ItemLine it={it} /> : <span class="muted">boş</span>}
              {it && <button class="small" onClick={() => c.actions.unequip(slot)}>Çıkar</button>}
            </li>
          );
        })}
      </ul>
      <h2>
        Envanter {s.inventory.length}/{INVENTORY_CAP}
        <button class="small" onClick={() => c.actions.sellAllUpTo(0)}>Sıradanları sat</button>
      </h2>
      <ul class="inv">
        {s.inventory.map((it) => (
          <li key={it.uid}>
            <ItemLine it={it} />
            <span class="btns">
              <button class="small" onClick={() => c.actions.equip(it.uid)}>Tak</button>
              <button class="small" onClick={() => c.actions.sell(it.uid)}>Sat ({formatNumber(sellValue(it))})</button>
            </span>
          </li>
        ))}
        {s.inventory.length === 0 && <li class="muted">Boş</li>}
      </ul>
    </div>
  );
}

function eventText(e: SequencedEvent): string | null {
  switch (e.type) {
    case 'kill':
      return `${ENEMY_BY_ID[e.defId]?.name ?? e.defId} öldü (+${e.gold} altın, +${e.xp} XP)`;
    case 'loot':
      return `Loot: ${itemName(e.item)} [${RARITY_NAMES[e.item.rarity]}]`;
    case 'levelUp':
      return `Seviye atladı: ${e.level}`;
    case 'waveStart':
      return `Dalga ${e.wave} (zorluk ${e.difficulty})`;
    case 'dungeonCleared':
      return `Dungeon temizlendi! Zorluk ${e.difficulty}`;
    case 'secured':
      return `Loot köye aktarıldı: ${e.items} eşya${e.autoSold ? ` (${e.autoSold} otomatik satıldı)` : ''}`;
    case 'heroDeath':
      return `Kahraman öldü! ${e.lostItems} eşya kayboldu`;
    case 'heroRecovered':
      return 'Kahraman iyileşti';
    case 'unlock':
      return `Yeni dungeon açıldı: ${getDungeon(e.dungeonId).name}`;
    case 'hit':
      return e.crit ? `${e.source} → ${e.target}: ${e.damage} KRİTİK` : null;
    default:
      return null;
  }
}

function EventLog({ events }: { events: SequencedEvent[] }) {
  const lines = events
    .map((e) => [e.seq, eventText(e)] as const)
    .filter((x): x is readonly [number, string] => x[1] !== null)
    .slice(-12)
    .reverse();
  return (
    <div class="panel log">
      <h2>Olaylar</h2>
      <ul>
        {lines.map(([seq, t]) => (
          <li key={seq}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function SummaryModal({ summary, onClose }: { summary: ProgressSummary; onClose: () => void }) {
  const mats = MATERIAL_IDS.filter((m) => summary.materials[m] > 0);
  return (
    <div class="modal-bg" onClick={onClose}>
      <div class="modal" data-testid="summary" onClick={(e) => e.stopPropagation()}>
        <h2>Sen yokken ({formatDuration(summary.simulatedMs)})</h2>
        {summary.capped && <p class="muted">Offline süre limiti: {formatDuration(summary.simulatedMs)}</p>}
        <ul>
          <li>{formatNumber(summary.gold)} altın</li>
          <li>{formatNumber(summary.xp)} XP{summary.levels > 0 && ` (+${summary.levels} seviye)`}</li>
          <li>{summary.itemsFound} eşya bulundu{summary.itemsLost > 0 && `, ${summary.itemsLost} kayboldu`}</li>
          <li>{summary.wavesCleared} dalga temizlendi, {summary.bossKills} boss</li>
          {summary.deaths > 0 && <li>{summary.deaths} kez öldü</li>}
          {mats.map((m) => (
            <li key={m}>
              {MATERIAL_NAMES[m]}: +{summary.materials[m]}
            </li>
          ))}
        </ul>
        <button onClick={onClose}>Tamam</button>
      </div>
    </div>
  );
}
