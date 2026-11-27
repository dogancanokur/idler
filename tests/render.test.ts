import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  animDurationMs,
  frameAt,
  frameRect,
  hitTimeMs,
  isAnimDone,
  normalizedAnchor,
  parseSheetMeta,
  resolveDirection,
  sheetFitsImage,
  sheetGrid,
} from '../src/render/sheet';
import { buildRoom, depthKey, enemySlot, gridToScreen, HERO_SLOT, LAYER, ROOM_H, ROOM_W, screenToGrid } from '../src/render/iso';
import { AssetManifest, assetUrl, loadManifest, parseManifest } from '../src/render/manifest';
import { ENEMY_VISUALS, ICON_BY_BASE, THEME_BY_CORE, THEMES, themeFor } from '../src/render/themes';
import { DUNGEONS, ENEMIES, ITEM_BASES } from '../src/core';
import { collectAssets, generateManifest } from '../scripts/gen-asset-manifest.mjs';

const HERO_JSON = {
  id: 'kahraman',
  frameWidth: 64,
  frameHeight: 64,
  anchor: { x: 32, y: 60 },
  directions: ['SE', 'SW', 'NE', 'NW'],
  animations: {
    idle: { row: 0, frames: 4, fps: 6, loop: true },
    walk: { row: 4, frames: 6, fps: 10, loop: true },
    attack: { row: 8, frames: 5, fps: 12, loop: false, hitFrame: 2 },
    hurt: { row: 12, frames: 2, fps: 10, loop: false },
    death: { row: 16, frames: 5, fps: 8, loop: false },
  },
};
const BOSS_JSON = {
  id: 'iskelet_boss',
  frameWidth: 96,
  frameHeight: 96,
  anchor: { x: 48, y: 92 },
  directions: ['SE', 'SW'],
  animations: {
    idle: { row: 0, frames: 4, fps: 6, loop: true },
    walk: { row: 2, frames: 6, fps: 10, loop: true },
    attack: { row: 4, frames: 5, fps: 12, loop: false, hitFrame: 2 },
    hurt: { row: 6, frames: 2, fps: 10, loop: false },
    death: { row: 8, frames: 5, fps: 8, loop: false },
  },
};

describe('sprite sheet metadata', () => {
  it('kahraman JSON (codex şeması) ayrıştırılır', () => {
    const m = parseSheetMeta(HERO_JSON)!;
    expect(m).not.toBeNull();
    expect(m.directions).toEqual(['SE', 'SW', 'NE', 'NW']);
    expect(m.animations.attack!.hitFrame).toBe(2);
    expect(sheetGrid(m)).toEqual({ cols: 6, rows: 20 });
    expect(sheetFitsImage(m, 384, 1280)).toBe(true);
    expect(sheetFitsImage(m, 384, 1216)).toBe(false);
    expect(normalizedAnchor(m)).toEqual({ x: 0.5, y: 60 / 64 });
  });

  it('gerçek asset JSON dosyaları geçerli ve PNG boyutuyla uyumlu', () => {
    const cases: Array<[string, number, number]> = [
      ['kahraman/kahraman', 384, 1280],
      ['dusman/fare', 384, 640],
      ['dusman/iskelet', 384, 640],
      ['dusman/iskelet_boss', 576, 960],
    ];
    for (const [p, w, h] of cases) {
      let raw: string;
      try {
        raw = readFileSync(`public/assets/${p}.json`, 'utf8');
      } catch {
        continue; // asset henüz yoksa atla
      }
      const m = parseSheetMeta(JSON.parse(raw));
      expect(m, p).not.toBeNull();
      expect(sheetFitsImage(m!, w, h), p).toBe(true);
    }
  });

  it('kare dikdörtgeni: sütun = kare, satır = row + yön', () => {
    const m = parseSheetMeta(HERO_JSON)!;
    const atk = m.animations.attack!;
    expect(frameRect(m, atk, 0, 0)).toEqual({ x: 0, y: 8 * 64, w: 64, h: 64 });
    expect(frameRect(m, atk, 3, 4)).toEqual({ x: 4 * 64, y: 11 * 64, w: 64, h: 64 });
    // sınır dışı kare/yön kırpılır
    expect(frameRect(m, atk, 9, 99)).toEqual({ x: 4 * 64, y: 11 * 64, w: 64, h: 64 });
    const b = parseSheetMeta(BOSS_JSON)!;
    expect(frameRect(b, b.animations.death!, 1, 2)).toEqual({ x: 192, y: 9 * 96, w: 96, h: 96 });
  });

  it('frameAt: loop sarar, loop olmayan son karede kalır', () => {
    const m = parseSheetMeta(HERO_JSON)!;
    const idle = m.animations.idle!; // 4 kare 6 fps
    expect(frameAt(idle, 0)).toBe(0);
    expect(frameAt(idle, 1000 / 6 + 1)).toBe(1);
    expect(frameAt(idle, (4 * 1000) / 6 + 1)).toBe(0);
    const death = m.animations.death!; // 5 kare 8 fps
    expect(frameAt(death, 10_000)).toBe(4);
    expect(isAnimDone(death, animDurationMs(death))).toBe(true);
    expect(isAnimDone(idle, 99_999)).toBe(false);
    expect(frameAt(idle, -5)).toBe(0);
  });

  it('vuruş anı hitFrame / fps', () => {
    const m = parseSheetMeta(HERO_JSON)!;
    expect(hitTimeMs(m.animations.attack!)).toBeCloseTo((2 * 1000) / 12);
    expect(hitTimeMs({ row: 0, frames: 5, fps: 10, loop: false })).toBe(200);
  });

  it('yön çözümleme: 2 yönlü düşmanda NE→SE, NW→SW; eksik yön aynalanır', () => {
    const b = parseSheetMeta(BOSS_JSON)!;
    expect(resolveDirection(b, 'SW')).toEqual({ index: 1, mirror: false });
    expect(resolveDirection(b, 'NE')).toEqual({ index: 0, mirror: false });
    expect(resolveDirection(b, 'NW')).toEqual({ index: 1, mirror: false });
    const only = parseSheetMeta({ ...BOSS_JSON, directions: ['SE'], animations: { idle: { row: 0, frames: 1, fps: 1, loop: true } } })!;
    expect(resolveDirection(only, 'SW')).toEqual({ index: 0, mirror: true });
  });

  it('geçersiz metadata reddedilir (yer tutucuya düşmek için)', () => {
    expect(parseSheetMeta(null)).toBeNull();
    expect(parseSheetMeta('x')).toBeNull();
    expect(parseSheetMeta({ ...HERO_JSON, frameWidth: 0 })).toBeNull();
    expect(parseSheetMeta({ ...HERO_JSON, directions: ['SE', 'UP'] })).toBeNull();
    expect(parseSheetMeta({ ...HERO_JSON, animations: {} })).toBeNull();
    expect(parseSheetMeta({ ...HERO_JSON, animations: { idle: { row: -1, frames: 4, fps: 6 } } })).toBeNull();
    // anchor/directions eksikse varsayılan
    const m = parseSheetMeta({ frameWidth: 64, frameHeight: 64, animations: { idle: { row: 0, frames: 4, fps: 6, loop: true } } })!;
    expect(m.anchor).toEqual({ x: 32, y: 60 });
    expect(m.directions.length).toBe(4);
  });
});

describe('izometrik geometri ve derinlik', () => {
  it('ızgara ↔ ekran (2:1, 64x32)', () => {
    expect(gridToScreen(0, 0)).toEqual({ x: 0, y: 0 });
    expect(gridToScreen(1, 0)).toEqual({ x: 32, y: 16 });
    expect(gridToScreen(0, 1)).toEqual({ x: -32, y: 16 });
    const p = gridToScreen(3.5, 7.25);
    const g = screenToGrid(p.x, p.y);
    expect(g.x).toBeCloseTo(3.5);
    expect(g.y).toBeCloseTo(7.25);
  });

  it('derinlik: ekranda aşağıdaki önde, eşitlikte katman, zemin hep altta', () => {
    expect(depthKey(100, LAYER.unit)).toBeGreaterThan(depthKey(99, LAYER.unit));
    expect(depthKey(100, LAYER.unit)).toBeGreaterThan(depthKey(100, LAYER.prop));
    expect(depthKey(100, LAYER.unit)).toBeLessThan(depthKey(101, LAYER.wall));
    expect(depthKey(500, LAYER.floor)).toBeLessThan(depthKey(-500, LAYER.wall));
    // aynı y ve katmanda soldaki önce
    expect(depthKey(50, LAYER.unit, -40)).toBeLessThan(depthKey(50, LAYER.unit, 40));
    // kahraman, arka duvarların önünde
    const hero = gridToScreen(HERO_SLOT.x, HERO_SLOT.y);
    const wall = gridToScreen(-1, Math.floor(HERO_SLOT.y));
    expect(depthKey(hero.y, LAYER.unit)).toBeGreaterThan(depthKey(wall.y, LAYER.wall + 1));
  });

  it('oda yerleşimi deterministik; duvarlar arka kenarlarda, proplar oda içinde', () => {
    const a = buildRoom(42, 5);
    const b = buildRoom(42, 5);
    expect(a).toEqual(b);
    expect(a.floor.length).toBe(ROOM_W * ROOM_H);
    expect(a.walls.every((w) => w.gx === -1 || w.gy === -1)).toBe(true);
    expect(a.walls.length).toBe(2 * (ROOM_W + 1 + ROOM_H));
    for (const p of a.props) {
      expect(p.index).toBeGreaterThanOrEqual(0);
      expect(p.index).toBeLessThan(5);
    }
    // her prop türü en az bir kez
    expect(new Set(a.props.map((p) => p.index)).size).toBe(5);
    expect(buildRoom(1, 0).props.length).toBe(0);
  });

  it('düşman yerleri kahramanın sağında, savaş alanı içinde', () => {
    const hx = gridToScreen(HERO_SLOT.x, HERO_SLOT.y).x;
    for (let i = 0; i < 4; i++) {
      const s = enemySlot(i, false);
      expect(gridToScreen(s.x, s.y).x).toBeGreaterThan(hx);
      expect(s.x).toBeLessThan(ROOM_W);
      expect(s.y).toBeLessThan(ROOM_H);
    }
  });
});

describe('asset manifest ve yedek (fallback)', () => {
  it('manifest ayrıştırma', () => {
    const m = parseManifest({ files: ['dusman/fare.png', 'dusman/fare.json', 'zemin/mahzen_zemin_1.png', 42, '../x', '/abs'] });
    expect(m.size).toBe(3);
    expect(m.hasSheet('dusman', 'fare')).toBe(true);
    expect(m.hasSheet('dusman', 'iskelet')).toBe(false);
    expect(m.hasImage('zemin', 'mahzen_zemin_1')).toBe(true);
    expect(parseManifest(null).size).toBe(0);
    expect(parseManifest({ files: 'x' }).size).toBe(0);
  });

  it('sheet için png VE json gerekir', () => {
    const m = new AssetManifest(['kahraman/kahraman.png']);
    expect(m.hasSheet('kahraman', 'kahraman')).toBe(false);
  });

  it('manifest yok / 404 / HTML (SPA fallback) / ağ hatası → boş manifest (sessiz)', async () => {
    const res = (ok: boolean, body: string) => async () => ({ ok, text: async () => body });
    expect((await loadManifest(res(false, 'not found'))).size).toBe(0);
    expect((await loadManifest(res(true, '<!doctype html><html>'))).size).toBe(0);
    expect((await loadManifest(res(true, '{bozuk'))).size).toBe(0);
    expect(
      (
        await loadManifest(async () => {
          throw new Error('ağ');
        })
      ).size,
    ).toBe(0);
    const urls: string[] = [];
    const m = await loadManifest(async (u) => {
      urls.push(u);
      return { ok: true, text: async () => JSON.stringify({ files: ['ui/btn_normal.png'] }) };
    }, './');
    expect(m.has('ui/btn_normal.png')).toBe(true);
    expect(urls).toEqual(['./assets/manifest.json']);
  });

  it('assetUrl çift / üretmez', () => {
    expect(assetUrl('/', 'assets/a.png')).toBe('/assets/a.png');
    expect(assetUrl('./', '/assets/a.png')).toBe('./assets/a.png');
    expect(assetUrl('/base', 'assets/a.png')).toBe('/base/assets/a.png');
  });

  it('manifest üretici betik: png/json listeler, manifest.json hariç, sıralı', () => {
    const root = mkdtempSync(join(tmpdir(), 'idler-assets-'));
    expect(generateManifest(root)).toBe(0); // klasör yokken de boş manifest yazar
    const dir = join(root, 'public', 'assets');
    mkdirSync(join(dir, 'dusman'), { recursive: true });
    mkdirSync(join(dir, 'zemin'), { recursive: true });
    writeFileSync(join(dir, 'dusman', 'fare.png'), '');
    writeFileSync(join(dir, 'dusman', 'fare.json'), '{}');
    writeFileSync(join(dir, 'zemin', 'notlar.txt'), '');
    writeFileSync(join(dir, 'zemin', '.gizli.png'), '');
    expect(collectAssets(dir).files).toEqual(['dusman/fare.json', 'dusman/fare.png']);
    expect(generateManifest(root)).toBe(2);
    const written = parseManifest(JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')));
    expect(written.hasSheet('dusman', 'fare')).toBe(true);
  });
});

describe('görsel veri eşlemeleri', () => {
  it('her dungeon teması ve her düşman bir görünüme sahip', () => {
    for (const d of DUNGEONS) {
      expect(THEME_BY_CORE[d.theme], d.id).toBeDefined();
      expect(THEMES[themeFor(d.theme)].props.length).toBe(5);
    }
    for (const e of ENEMIES) {
      const v = ENEMY_VISUALS[e.id];
      expect(v, e.id).toBeDefined();
      expect(v!.boss, e.id).toBe(!!e.boss);
    }
    expect(themeFor('yok')).toBe('mahzen');
  });

  it('her eşya tabanının ikon id eşlemesi var', () => {
    for (const b of ITEM_BASES) expect(ICON_BY_BASE[b.id], b.id).toMatch(/^[a-z_]+$/);
  });
});
