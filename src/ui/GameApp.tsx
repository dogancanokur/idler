/**
 * Oyun arayüzü (Faz 3): üst çubuk, sol kahraman paneli, ortada PixiJS sahnesi, sağda sekmeler.
 * Controller bildirimi en fazla ~4/sn gelir; her karede yeniden çizim yok.
 * Debug arayüzü: `?debug=1`.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameController } from '../app/GameController';
import {
  formatDuration,
  formatNumber,
  getDungeon,
  isBossWave,
  MATERIAL_IDS,
  MATERIAL_NAMES,
  SECURE_EVERY_WAVES,
  xpToNext,
  type GameState,
  type ProgressSummary,
} from '../core';
import { sharedManifest, type AssetManifest } from '../render/manifest';
import type { IsoScene } from '../render/IsoScene';
import type { EventLogStore } from './eventLog';
import { HeroPanel } from './HeroPanel';
import { CoinIcon, MaterialIcon } from './icons';
import { DungeonTab, EventsTab, InventoryTab, VillageTab } from './Tabs';
import { uiSkin } from './uiSkin';
import { Bar, ItemTooltip, useControllerVersion, type TipState } from './widgets';

type TabId = 'kahraman' | 'envanter' | 'dungeon' | 'olaylar' | 'koy';

const TABS: ReadonlyArray<{ id: TabId; label: string; disabled?: boolean; narrowOnly?: boolean }> = [
  { id: 'kahraman', label: 'Kahraman', narrowOnly: true },
  { id: 'envanter', label: 'Envanter' },
  { id: 'dungeon', label: 'Dungeon' },
  { id: 'olaylar', label: 'Olaylar' },
  { id: 'koy', label: 'Köy', disabled: true },
];

export function GameApp({ controller, log }: { controller: GameController; log: EventLogStore }) {
  useControllerVersion(controller);
  const s = controller.state;
  const [tab, setTab] = useState<TabId>(s.run.phase === 'idle' ? 'dungeon' : 'envanter');
  const [tip, setTip] = useState<TipState | null>(null);
  const [manifest, setManifest] = useState<AssetManifest | null>(null);
  useEffect(() => {
    void sharedManifest().then(setManifest);
  }, []);
  const newItems = s.inventory.length;
  // Mutlak URL: CSS değişkenindeki göreli url() stil dosyasına göre çözülür (build'de yanlış yol).
  const skin = uiSkin(manifest, new URL(import.meta.env.BASE_URL, location.href).href);

  return (
    <div class={`game ${skin.className}`} style={skin.vars} data-testid="game">
      <TopBar c={controller} s={s} manifest={manifest} />
      <aside class="col-left">
        <HeroPanel c={controller} s={s} manifest={manifest} setTip={setTip} />
      </aside>
      <main class="col-stage">
        <Stage c={controller} s={s} log={log} onEnter={() => setTab('dungeon')} />
      </main>
      <aside class="col-right">
        <nav class="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              class={`tab ${tab === t.id ? 'on' : ''} ${t.narrowOnly ? 'narrow-only' : ''}`}
              disabled={t.disabled}
              title={t.disabled ? 'Yakında' : undefined}
              data-testid={`tab-${t.id}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === 'envanter' && newItems > 0 && <span class="tab-badge">{newItems}</span>}
              {t.disabled && <span class="tab-soon">Yakında</span>}
            </button>
          ))}
        </nav>
        <div class="tab-wrap">
          {tab === 'kahraman' && <HeroPanel c={controller} s={s} manifest={manifest} setTip={setTip} />}
          {tab === 'envanter' && <InventoryTab c={controller} s={s} manifest={manifest} setTip={setTip} />}
          {tab === 'dungeon' && <DungeonTab c={controller} s={s} />}
          {tab === 'olaylar' && <EventsTab log={log} />}
          {tab === 'koy' && <VillageTab />}
        </div>
      </aside>
      {tip && <ItemTooltip tip={tip} hero={s.hero} />}
      {controller.pendingSummary && <SummaryModal summary={controller.pendingSummary} manifest={manifest} onClose={() => controller.dismissSummary()} />}
      {controller.loadError && <div class="toast warn">Kayıt yüklenemedi, yeni oyun başlatıldı ({controller.loadError}).</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function TopBar({ c, s, manifest }: { c: GameController; s: GameState; manifest: AssetManifest | null }) {
  const h = s.hero;
  const need = xpToNext(h.level);
  const mats = MATERIAL_IDS.filter((m) => s.materials[m] > 0);
  const [saved, setSaved] = useState(false);
  return (
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" />
        Idler
      </div>
      <div class="res gold" title="Altın" data-testid="gold">
        <CoinIcon size={20} manifest={manifest} />
        <b>{formatNumber(s.gold)}</b>
      </div>
      <div class="res mats">
        {mats.length === 0 && <span class="muted">Hammadde yok</span>}
        {mats.map((m) => (
          <span key={m} class="mat" title={MATERIAL_NAMES[m]}>
            <MaterialIcon id={m} manifest={manifest} />
            {formatNumber(s.materials[m])}
          </span>
        ))}
      </div>
      <div class="lvl">
        <span class="lvl-badge big">Sv {h.level}</span>
        <div class="lvl-xp">
          <Bar kind="xp" value={h.xp} max={need} small label={`${formatNumber(h.xp)} / ${formatNumber(need)} XP`} />
        </div>
        {h.statPoints > 0 && <span class="pts-pill" title="Dağıtılmamış stat puanı">+{h.statPoints}</span>}
      </div>
      <div class="top-actions">
        <button
          class="btn small"
          onClick={() => {
            c.save();
            setSaved(true);
            setTimeout(() => setSaved(false), 1200);
          }}
        >
          {saved ? 'Kaydedildi' : 'Kaydet'}
        </button>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Sahne alanı + HUD

const PHASE_TEXT: Record<GameState['run']['phase'], string> = {
  idle: 'Köyde',
  fighting: 'Savaşıyor',
  resting: 'Dinleniyor',
  recovering: 'İyileşiyor',
};

function Stage({ c, s, log, onEnter }: { c: GameController; s: GameState; log: EventLogStore; onEnter: () => void }) {
  const run = s.run;
  const inRun = run.phase === 'fighting' || run.phase === 'resting';
  const d = run.dungeonId ? getDungeon(run.dungeonId) : null;
  return (
    <div class="stage">
      <SceneHost c={c} />
      {d && inRun && (
        <div class="hud-top">
          <span class="hud-dname">{d.name}</span>
          <span class={`hud-phase ph-${run.phase}`}>{PHASE_TEXT[run.phase]}</span>
        </div>
      )}
      {d && inRun && <WaveHud s={s} />}
      {run.phase === 'recovering' && <DeathOverlay s={s} lost={log.lastLostItems} />}
      {run.phase === 'idle' && (
        <div class="idle-card">
          <h3>Kahraman köyde dinleniyor</h3>
          <p>Bir zindan seç ve savaşa gönder. Kahraman kendi kendine savaşır; sen ekipman ve statlarla ilgilen.</p>
          <div class="idle-actions">
            <button
              class="btn primary"
              onClick={() => {
                const last = s.lastDungeon;
                c.actions.enterDungeon(last?.id ?? 'cellar', last?.difficulty ?? 1);
              }}
            >
              {s.lastDungeon ? `Geri dön: ${getDungeon(s.lastDungeon.id).name}` : "Mahzen'e gir"}
            </button>
            <button class="btn" onClick={onEnter}>
              Dungeon seç
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WaveHud({ s }: { s: GameState }) {
  const run = s.run;
  const d = getDungeon(run.dungeonId!);
  const total = d.normalWaves + 1;
  const pips = [];
  for (let w = 1; w <= total; w++) {
    const boss = isBossWave(d, w);
    const st = w < run.wave ? 'done' : w === run.wave ? 'cur' : '';
    const safe = !boss && w % SECURE_EVERY_WAVES === 0;
    pips.push(<span key={w} class={`pip ${st} ${boss ? 'boss' : ''} ${safe ? 'safe' : ''}`} title={boss ? 'Boss' : safe ? 'Güvenli aktarma' : `Dalga ${w}`} />);
  }
  const carried = run.carried.items.length;
  const mats = MATERIAL_IDS.reduce((t, m) => t + run.carried.materials[m], 0);
  const nextSafe = isBossWave(d, run.wave) ? run.wave : Math.min(total, Math.ceil(run.wave / SECURE_EVERY_WAVES) * SECURE_EVERY_WAVES);
  return (
    <div class="hud-bottom" data-testid="wave-hud">
      <div class="hud-wave">
        <span class="hud-label">
          Dalga <b data-testid="wave">{run.wave}</b>/{total}
          {isBossWave(d, run.wave) && <span class="boss-tag">BOSS</span>}
        </span>
        <span class="pips">{pips}</span>
        <span class="hud-label">
          Zorluk <b data-testid="difficulty">{run.difficulty}</b>
        </span>
      </div>
      <div class={`hud-carried ${carried + mats > 0 ? 'has' : ''}`} data-testid="carried">
        Taşınan: <b>{carried}</b> eşya{mats > 0 && <> + <b>{mats}</b> hammadde</>}
        <span class="warn-text"> — ölürsen kaybolur</span>
        <span class="muted"> · güvenli aktarma: dalga {nextSafe}</span>
      </div>
    </div>
  );
}

function DeathOverlay({ s, lost }: { s: GameState; lost: number }) {
  const run = s.run;
  const done = run.phaseDuration - run.phaseTimer;
  return (
    <div class="death-overlay" data-testid="death-overlay">
      <div class="death-card">
        <div class="death-title">Kahraman yere düştü</div>
        <div class="death-sub">Köye dönüyor ve iyileşiyor…</div>
        <Bar kind="recover" value={done} max={run.phaseDuration} label={`Kalan ${formatDuration(Math.max(0, run.phaseTimer))}`} />
        <div class="death-info">
          {lost > 0 ? <>Taşınan <b>{lost}</b> eşya kayboldu. Altın ve XP korundu.</> : 'Kaybedilen eşya yok. Altın ve XP korundu.'}
        </div>
        <div class="death-info muted">
          {s.settings.autoReenter && s.lastDungeon
            ? `İyileşince otomatik olarak geri dönecek: ${getDungeon(s.lastDungeon.id).name}.`
            : 'İyileşince köyde bekleyecek.'}
        </div>
      </div>
    </div>
  );
}

/** PixiJS sahnesini dinamik yükleyip bağlar (debug modu Pixi indirmez). */
function SceneHost({ c }: { c: GameController }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let scene: IsoScene | null = null;
    let cancelled = false;
    void import('../render/IsoScene')
      .then(({ IsoScene }) => IsoScene.create(ref.current!, c))
      .then((sc) => {
        if (cancelled) return sc.destroy();
        scene = sc;
        if (import.meta.env.DEV) {
          const w = window as unknown as { __idler?: Record<string, unknown> };
          if (w.__idler) w.__idler.scene = sc;
        }
      })
      .catch((e) => {
        console.error('Sahne başlatılamadı', e);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      scene?.destroy();
    };
  }, [c]);
  return (
    <div class="scene-host" ref={ref} data-testid="scene">
      {failed && <div class="scene-fail">Grafik başlatılamadı (WebGL yok?). Oyun arka planda devam ediyor.</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------

function SummaryModal({ summary, manifest, onClose }: { summary: ProgressSummary; manifest: AssetManifest | null; onClose: () => void }) {
  const mats = MATERIAL_IDS.filter((m) => summary.materials[m] > 0);
  return (
    <div class="modal-bg" onClick={onClose}>
      <div class="modal" data-testid="summary" onClick={(e) => e.stopPropagation()}>
        <div class="modal-orn" />
        <h2>Sen yokken</h2>
        <div class="modal-sub">{formatDuration(summary.simulatedMs)} geçti{summary.capped && ' (offline süre sınırı)'}</div>
        <div class="sum-grid">
          <div class="sum gold">
            <CoinIcon size={26} manifest={manifest} />
            <b>{formatNumber(summary.gold)}</b>
            <span>altın</span>
          </div>
          <div class="sum">
            <b>{formatNumber(summary.xp)}</b>
            <span>XP{summary.levels > 0 && ` · +${summary.levels} seviye`}</span>
          </div>
          <div class="sum">
            <b>{summary.wavesCleared}</b>
            <span>dalga · {summary.bossKills} boss</span>
          </div>
          <div class="sum">
            <b>{summary.itemsFound}</b>
            <span>eşya bulundu</span>
          </div>
        </div>
        {(summary.deaths > 0 || summary.itemsLost > 0 || summary.itemsAutoSold > 0) && (
          <ul class="sum-notes">
            {summary.deaths > 0 && <li class="bad">{summary.deaths} kez düştü, {summary.itemsLost} eşya kayboldu</li>}
            {summary.itemsAutoSold > 0 && <li>Envanter dolu: {summary.itemsAutoSold} eşya otomatik satıldı</li>}
          </ul>
        )}
        {mats.length > 0 && (
          <div class="sum-mats">
            {mats.map((m) => (
              <span key={m} class="mat">
                <MaterialIcon id={m} manifest={manifest} /> +{summary.materials[m]} {MATERIAL_NAMES[m]}
              </span>
            ))}
          </div>
        )}
        <button class="btn primary wide" onClick={onClose}>
          Devam
        </button>
      </div>
    </div>
  );
}
