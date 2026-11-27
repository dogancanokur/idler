/**
 * Basit satır içi SVG ikonlar (asset ikonları gelene kadar). Ikon asset'i manifest'te varsa
 * `ItemIcon` onu kullanır (public/assets/ikon/<id>.png).
 */
import type { Item, Slot } from '../core';
import { ICON_BY_BASE, MATERIAL_ICON } from '../render/themes';
import type { AssetManifest } from '../render/manifest';

const P: Record<Slot, string> = {
  weapon: 'M19 3l2 2-10 10-2-2zM8.5 13.5l2 2-1.5 1.5 1.5 1.5-1.5 1.5-1.5-1.5L5 20.5 3.5 19l2.5-2.5L4.5 15 6 13.5l1.5 1.5z',
  helmet: 'M12 3c-4.4 0-8 3.6-8 8v6h3v-5h2v8h6v-8h2v5h3v-6c0-4.4-3.6-8-8-8zm-1 3h2v5h-2z',
  armor: 'M7 3l-4 3 2 5 2-1v11h10V10l2 1 2-5-4-3-2 2c-1 1-2 1.5-3 1.5S10 6 9 5z',
  gloves: 'M8 21v-4L5 13V7a1 1 0 012 0v4h1V4a1 1 0 012 0v6h1V3a1 1 0 012 0v7h1V5a1 1 0 012 0v8l-2 4v4z',
  boots: 'M7 3h6v10l6 3c1 .5 2 1.5 2 3v2H4v-3c0-1 .5-2 1-2.5L7 14z',
  ring: 'M12 8a6.5 6.5 0 106.5 6.5A6.5 6.5 0 0012 8zm0 2.5a4 4 0 11-4 4 4 4 0 014-4zM9.5 2h5L16 5l-4 3-4-3z',
  amulet: 'M5 3c0 5 3 8 7 9 4-1 7-4 7-9h-2c0 3.5-2 6-5 7-3-1-5-3.5-5-7zm7 10l3.5 4L12 22l-3.5-5z',
};

export function SlotGlyph({ slot, size = 26 }: { slot: Slot; size?: number }) {
  return (
    <svg class="glyph" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={P[slot]} fill="currentColor" />
    </svg>
  );
}

export function ItemIcon({ item, manifest, size = 30 }: { item: Item; manifest: AssetManifest | null; size?: number }) {
  const id = ICON_BY_BASE[item.baseId];
  if (id && manifest?.hasImage('ikon', id))
    return <img class="icon-img" src={`${import.meta.env.BASE_URL}assets/ikon/${id}.png`} width={size} height={size} alt="" draggable={false} />;
  return <SlotGlyph slot={item.slot} size={size} />;
}

export function CoinIcon({ size = 16, manifest }: { size?: number; manifest?: AssetManifest | null }) {
  if (manifest?.hasImage('ikon', 'altin'))
    return <img class="icon-img coin" src={`${import.meta.env.BASE_URL}assets/ikon/altin.png`} width={size} height={size} alt="" />;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" class="coin">
      <ellipse cx="8" cy="10.5" rx="6" ry="3" fill="#a87a22" stroke="#1b1626" stroke-width="1" />
      <ellipse cx="8" cy="8" rx="6" ry="3" fill="#e2b94a" stroke="#1b1626" stroke-width="1" />
      <ellipse cx="8" cy="5.5" rx="6" ry="3" fill="#f2d27a" stroke="#1b1626" stroke-width="1" />
    </svg>
  );
}

const MAT_COLORS: Record<string, string> = {
  wood: '#8b5a34',
  stone: '#8a7a78',
  bone: '#f4eedc',
  ironOre: '#b07a52',
  soulEssence: '#7fd6a8',
  steel: '#9fb4c7',
  dragonScale: '#b23a33',
};

export function MaterialIcon({ id, manifest, size = 16 }: { id: string; manifest: AssetManifest | null; size?: number }) {
  const icon = MATERIAL_ICON[id];
  if (icon && manifest?.hasImage('ikon', icon))
    return <img class="icon-img" src={`${import.meta.env.BASE_URL}assets/ikon/${icon}.png`} width={size} height={size} alt="" />;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.5l5.5 4v5L8 14.5l-5.5-4v-5z" fill={MAT_COLORS[id] ?? '#aaa'} stroke="#1b1626" stroke-width="1.2" />
      <path d="M8 1.5l5.5 4L8 8 2.5 5.5z" fill="#fff" opacity="0.25" />
    </svg>
  );
}
