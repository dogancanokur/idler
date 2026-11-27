/** Ortak küçük UI bileşenleri: çubuk, eşya hücresi, ipucu (tooltip). */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameController } from '../app/GameController';
import {
  affixText,
  formatNumber,
  itemName,
  RARITY_COLORS,
  RARITY_NAMES,
  sellValue,
  SLOT_NAMES,
  type Hero,
  type Item,
} from '../core';
import type { AssetManifest } from '../render/manifest';
import { ItemIcon, SlotGlyph } from './icons';
import { compareWithEquipped, formatDiff, upgradeScore } from './itemCompare';

export function useControllerVersion(c: GameController): number {
  const [v, setV] = useState(0);
  useEffect(() => c.subscribe(() => setV((x) => x + 1)), [c]);
  return v;
}

export function Bar({
  value,
  max,
  kind,
  label,
  small,
}: {
  value: number;
  max: number;
  kind: 'hp' | 'xp' | 'recover' | 'boss';
  label?: string;
  small?: boolean;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div class={`bar bar-${kind}${small ? ' bar-small' : ''}`}>
      <div class="bar-fill" style={{ width: `${pct}%` }} />
      {label && <span class="bar-label">{label}</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// İpucu (tooltip) — tek global örnek

export interface TipState {
  item: Item;
  /** Takılı eşya ipucu mu (karşılaştırma gösterilmez) */
  equipped: boolean;
  x: number;
  y: number;
}

export type SetTip = (t: TipState | null) => void;

export function ItemTooltip({ tip, hero }: { tip: TipState; hero: Hero }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: tip.x + 16, top: tip.y + 16 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = tip.x + 18;
    let top = tip.y + 14;
    if (left + w > window.innerWidth - 8) left = tip.x - w - 14;
    if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - h - 8);
    setPos({ left: Math.max(8, left), top });
  }, [tip.x, tip.y, tip.item.uid]);

  const it = tip.item;
  const cur = hero.equipment[it.slot];
  const diffs = tip.equipped ? [] : compareWithEquipped(hero, it);
  const up = 1 + 0.1 * it.upgrade;
  return (
    <div class={`tooltip r${it.rarity}`} ref={ref} style={{ left: `${pos.left}px`, top: `${pos.top}px` }} data-testid="tooltip">
      <div class="tt-name" style={{ color: RARITY_COLORS[it.rarity] }}>
        {itemName(it)}
      </div>
      <div class="tt-sub">
        {RARITY_NAMES[it.rarity]} {SLOT_NAMES[it.slot].toLocaleLowerCase('tr')} · eşya seviyesi {it.ilvl}
      </div>
      <div class="tt-sep" />
      <ul class="tt-base">
        {it.attack > 0 && <li>Saldırı <b>{(it.attack * up).toFixed(1)}</b></li>}
        {it.armor > 0 && <li>Zırh <b>{(it.armor * up).toFixed(1)}</b></li>}
        {it.hp > 0 && <li>HP <b>{Math.round(it.hp * up)}</b></li>}
      </ul>
      {it.affixes.length > 0 && (
        <ul class="tt-affix">
          {it.affixes.map((a, i) => (
            <li key={i}>{affixText(a)}</li>
          ))}
        </ul>
      )}
      {!tip.equipped && (
        <>
          <div class="tt-sep" />
          <div class="tt-cmp-title">{cur ? <>Takılı: <span style={{ color: RARITY_COLORS[cur.rarity] }}>{itemName(cur)}</span></> : 'Slot boş'}</div>
          {diffs.length === 0 ? (
            <div class="tt-muted">Stat değişikliği yok</div>
          ) : (
            <ul class="tt-cmp">
              {diffs.map((d) => (
                <li key={d.key} class={d.diff > 0 ? 'pos' : 'neg'}>
                  <span>{d.label}</span>
                  <b>{formatDiff(d)}</b>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div class="tt-foot">
        <span class="tt-sell">Satış: {formatNumber(sellValue(it))} altın</span>
        <span class="tt-hint">{tip.equipped ? 'Tıkla: çıkar' : 'Tıkla: tak · Shift+tık: sat'}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eşya hücresi

export function ItemCell({
  item,
  hero,
  manifest,
  setTip,
  onClick,
  onSell,
  equipped,
}: {
  item: Item;
  hero: Hero;
  manifest: AssetManifest | null;
  setTip: SetTip;
  onClick: (shift: boolean) => void;
  onSell?: () => void;
  equipped?: boolean;
}) {
  const score = equipped ? 0 : upgradeScore(compareWithEquipped(hero, item));
  const show = (e: MouseEvent) => setTip({ item, equipped: !!equipped, x: e.clientX, y: e.clientY });
  return (
    <div class={`cell r${item.rarity}`} data-testid={equipped ? 'equip-cell' : 'inv-cell'}>
      <button
        class="cell-btn"
        onMouseEnter={show}
        onMouseMove={show}
        onMouseLeave={() => setTip(null)}
        onClick={(e) => {
          setTip(null);
          onClick(e.shiftKey);
        }}
        aria-label={itemName(item)}
      >
        <ItemIcon item={item} manifest={manifest} />
        {item.upgrade > 0 && <span class="cell-up">+{item.upgrade}</span>}
        {score > 0.05 && <span class="cell-better" title="Takılıdan daha iyi" />}
        <span class="cell-ilvl">{item.ilvl}</span>
      </button>
      {onSell && (
        <button
          class="cell-sell"
          title={`Sat (${formatNumber(sellValue(item))} altın)`}
          onClick={() => {
            setTip(null);
            onSell();
          }}
        >
          Sat
        </button>
      )}
    </div>
  );
}

export function EmptySlot({ slot, label }: { slot: Item['slot']; label: string }) {
  return (
    <div class="cell empty" title={`${label} (boş)`}>
      <SlotGlyph slot={slot} size={26} />
    </div>
  );
}

export function Panel({ title, children, class: cls, right }: { title?: ComponentChildren; children: ComponentChildren; class?: string; right?: ComponentChildren }) {
  return (
    <section class={`panel ${cls ?? ''}`}>
      {title && (
        <h2 class="panel-title">
          <span>{title}</span>
          {right && <span class="panel-right">{right}</span>}
        </h2>
      )}
      {children}
    </section>
  );
}
