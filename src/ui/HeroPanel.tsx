/** Sol panel: kahraman statları, stat dağıtımı, ekipman ızgarası. */
import type { GameController } from '../app/GameController';
import { derivedStats, formatNumber, SLOT_NAMES, STAT_KEYS, STAT_NAMES, xpToNext, type GameState, type Slot } from '../core';
import type { AssetManifest } from '../render/manifest';
import { Bar, EmptySlot, ItemCell, Panel, type SetTip } from './widgets';

const STAT_HINT: Record<string, string> = {
  str: 'Saldırı +2',
  agi: 'Saldırı hızı ve kritik',
  vit: 'Max HP +10',
  int: 'XP kazancı +%1',
};

/** Kağıt bebek düzeni (3 sütun) */
const LAYOUT: ReadonlyArray<Slot | null> = ['ring', 'helmet', 'amulet', 'weapon', 'armor', 'gloves', null, 'boots', null];

export function HeroPanel({ c, s, manifest, setTip }: { c: GameController; s: GameState; manifest: AssetManifest | null; setTip: SetTip }) {
  const h = s.hero;
  const d = derivedStats(h);
  return (
    <div class="hero-panel">
      <Panel title={<>{h.name} <span class="lvl-badge">Sv {h.level}</span></>}>
        <Bar kind="hp" value={h.hp} max={d.maxHp} label={`HP ${Math.ceil(h.hp)} / ${d.maxHp}`} />
        <Bar kind="xp" small value={h.xp} max={xpToNext(h.level)} label={`XP ${formatNumber(h.xp)} / ${formatNumber(xpToNext(h.level))}`} />
        <div class="stat-head">
          <span>Statlar</span>
          <span class={`points ${h.statPoints > 0 ? 'has' : ''}`} data-testid="stat-points">
            {h.statPoints > 0 ? `${h.statPoints} puan dağıt` : 'Puan yok'}
          </span>
        </div>
        <table class="stat-table">
          <tbody>
            {STAT_KEYS.map((k) => (
              <tr key={k} title={STAT_HINT[k]}>
                <td class="stat-name">{STAT_NAMES[k]}</td>
                <td class="stat-val">
                  {d[k]}
                  {d[k] !== h.stats[k] && <span class="bonus"> (+{d[k] - h.stats[k]})</span>}
                </td>
                <td class="stat-btn">
                  <button class="btn-plus" disabled={h.statPoints < 1} onClick={() => c.actions.allocateStat(k)} aria-label={`${STAT_NAMES[k]} +1`}>
                    +
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl class="derived">
          <dt>Saldırı</dt>
          <dd>{d.attack.toFixed(1)}</dd>
          <dt>Hız</dt>
          <dd>{d.attackSpeed.toFixed(2)}/sn</dd>
          <dt>Zırh</dt>
          <dd>{d.armor.toFixed(1)}</dd>
          <dt>Kritik</dt>
          <dd>%{(d.critChance * 100).toFixed(1)}</dd>
          <dt>XP</dt>
          <dd>×{d.xpMult.toFixed(2)}</dd>
          <dt>Altın</dt>
          <dd>×{d.goldMult.toFixed(2)}</dd>
        </dl>
      </Panel>
      <Panel title="Ekipman" class="equip-panel">
        <div class="equip-grid">
          {LAYOUT.map((slot, i) => {
            if (!slot) return <div key={i} class="equip-spacer" />;
            const it = h.equipment[slot];
            return (
              <div key={slot} class="equip-slot">
                {it ? (
                  <ItemCell item={it} hero={h} manifest={manifest} setTip={setTip} equipped onClick={() => c.actions.unequip(slot)} />
                ) : (
                  <EmptySlot slot={slot} label={SLOT_NAMES[slot]} />
                )}
                <span class="equip-label">{SLOT_NAMES[slot]}</span>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
