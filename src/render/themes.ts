/**
 * Görsel veri: dungeon temaları, düşman görünümleri, asset id eşlemeleri.
 * Çekirdek id'leri (İngilizce) ↔ asset id'leri (docs/codex, Türkçe ASCII).
 * Saf veri — PixiJS bilmez.
 */

export type ThemeId = 'mahzen' | 'magara' | 'mezarlik' | 'kale' | 'ejderha_ini';
export const THEME_IDS: readonly ThemeId[] = ['mahzen', 'magara', 'mezarlik', 'kale', 'ejderha_ini'];

/** core DungeonDef.theme → asset tema id */
export const THEME_BY_CORE: Readonly<Record<string, ThemeId>> = {
  cellar: 'mahzen',
  cave: 'magara',
  graveyard: 'mezarlik',
  keep: 'kale',
  lair: 'ejderha_ini',
};

export function themeFor(coreTheme: string | undefined | null): ThemeId {
  return (coreTheme && THEME_BY_CORE[coreTheme]) || 'mahzen';
}

export type PropKind =
  | 'torch' | 'barrel' | 'bones' | 'crate' | 'web'
  | 'crystal' | 'rock' | 'mushroom' | 'campfire' | 'totem'
  | 'grave' | 'cross' | 'tree' | 'coffin' | 'candles'
  | 'rack' | 'chest' | 'flag'
  | 'gold' | 'skull' | 'egg' | 'spikes' | 'lava';

export interface PropDef {
  /** asset id (public/assets/zemin/<id>.png) */
  id: string;
  kind: PropKind;
  /** Işık yayar mı (meşale/ateş/mum/lav) — renk */
  light?: number;
}

export interface ThemeDef {
  id: ThemeId;
  /** Arka plan (canvas) */
  background: number;
  /** Zemin 3 varyant ana rengi */
  floor: readonly [number, number, number];
  /** Zemin derz/kenar rengi */
  floorLine: number;
  /** Duvar: üst, sol, sağ yüz */
  wall: readonly [number, number, number];
  wallLine: number;
  /** Ortam parçacığı rengi (toz/kor/sis) */
  mote: number;
  moteAdditive: boolean;
  /** Vinyet koyuluğu 0..1 */
  vignette: number;
  props: readonly PropDef[];
}

const P = (id: string, kind: PropKind, light?: number): PropDef => (light === undefined ? { id, kind } : { id, kind, light });

export const THEMES: Readonly<Record<ThemeId, ThemeDef>> = {
  mahzen: {
    id: 'mahzen',
    background: 0x141018,
    floor: [0x5a4f55, 0x544a50, 0x5f5458],
    floorLine: 0x3a2e3f,
    wall: [0x8a7a78, 0x5a4a52, 0x3a2e3f],
    wallLine: 0x1b1626,
    mote: 0xc4b8a8,
    moteAdditive: false,
    vignette: 0.75,
    props: [
      P('mahzen_mesale', 'torch', 0xf28c28),
      P('mahzen_varil', 'barrel'),
      P('mahzen_kemik_yigini', 'bones'),
      P('mahzen_sandik_kirik', 'crate'),
      P('mahzen_orumcek_agi', 'web'),
    ],
  },
  magara: {
    id: 'magara',
    background: 0x130f0c,
    floor: [0x5e4530, 0x574030, 0x654a33],
    floorLine: 0x3d2a1d,
    wall: [0x8a7a78, 0x5e4a3a, 0x3d2e26],
    wallLine: 0x1b1626,
    mote: 0x7fd6a8,
    moteAdditive: true,
    vignette: 0.75,
    props: [
      P('magara_kristal', 'crystal', 0x7fd6c8),
      P('magara_kaya', 'rock'),
      P('magara_mantar', 'mushroom', 0xa3c45a),
      P('magara_kamp_atesi', 'campfire', 0xf28c28),
      P('magara_kemik_cubuk', 'totem'),
    ],
  },
  mezarlik: {
    id: 'mezarlik',
    background: 0x0f0f17,
    floor: [0x3a3d3a, 0x353a36, 0x3d3a42],
    floorLine: 0x262630,
    wall: [0x6f7268, 0x4a4d48, 0x2f3230],
    wallLine: 0x1b1626,
    mote: 0x7fd6a8,
    moteAdditive: true,
    vignette: 0.8,
    props: [
      P('mezarlik_mezar_tasi', 'grave'),
      P('mezarlik_mezar_hac', 'cross'),
      P('mezarlik_olu_agac', 'tree'),
      P('mezarlik_lahit', 'coffin'),
      P('mezarlik_mum_kumesi', 'candles', 0xd8e88a),
    ],
  },
  kale: {
    id: 'kale',
    background: 0x15131a,
    floor: [0x8a8078, 0x847a72, 0x90857a],
    floorLine: 0x5a4a52,
    wall: [0xc4b8a8, 0x8a7a78, 0x5a4a52],
    wallLine: 0x1b1626,
    mote: 0xe8d8b0,
    moteAdditive: false,
    vignette: 0.6,
    props: [
      P('kale_mesale', 'torch', 0xf28c28),
      P('kale_varil', 'barrel'),
      P('kale_silah_rafi', 'rack'),
      P('kale_sandik', 'chest'),
      P('kale_bayrak', 'flag'),
    ],
  },
  ejderha_ini: {
    id: 'ejderha_ini',
    background: 0x120a0a,
    floor: [0x3a2c2c, 0x352828, 0x3f2f2a],
    floorLine: 0x1f1515,
    wall: [0x4a3a3a, 0x2a2330, 0x1d171f],
    wallLine: 0x0d0a10,
    mote: 0xf28c28,
    moteAdditive: true,
    vignette: 0.7,
    props: [
      P('ejderha_ini_altin_yigini', 'gold', 0xe2b94a),
      P('ejderha_ini_kafatasi', 'skull'),
      P('ejderha_ini_yumurta', 'egg', 0xb23a33),
      P('ejderha_ini_kaya_sivri', 'spikes'),
      P('ejderha_ini_lav_catlagi', 'lava', 0xf28c28),
    ],
  },
};

export function floorAssetId(theme: ThemeId, variant: number): string {
  return `${theme}_zemin_${variant + 1}`;
}
export function wallAssetId(theme: ThemeId, variant: number): string {
  return `${theme}_duvar_${variant + 1}`;
}

// ---------------------------------------------------------------------------
// Birimler

export type BodyShape = 'biped' | 'quad' | 'ghost' | 'robed' | 'dragon';

export interface UnitVisual {
  /** asset id (public/assets/<kategori>/<id>.png + .json); yoksa null */
  assetId: string | null;
  category: 'kahraman' | 'dusman';
  shape: BodyShape;
  /** Gövde ana rengi */
  body: number;
  /** İkincil renk (kıyafet/zırh) */
  accent: number;
  /** Göz rengi */
  eye: number;
  /** Baş rengi (yoksa gövde rengi) */
  head?: number;
  /** Yer tutucu boyut çarpanı (1 = normal, boss ~1.5, ejderha ~2) */
  size: number;
  /** Boss mu (taç, büyük HP çubuğu, isim etiketi) */
  boss: boolean;
  /** Sheet ölçeği (ör. 96'lık boss sheet'ini normal düşman olarak küçük göstermek için) */
  sheetScale: number;
  /** Silah çizgisi */
  weapon: 'sword' | 'club' | 'bow' | 'staff' | 'crossbow' | 'dagger' | 'none';
}

const U = (
  assetId: string | null,
  shape: BodyShape,
  body: number,
  accent: number,
  opts: Partial<Pick<UnitVisual, 'eye' | 'size' | 'boss' | 'sheetScale' | 'weapon' | 'head'>> = {},
): UnitVisual => ({
  ...(opts.head !== undefined ? { head: opts.head } : {}),
  assetId,
  category: 'dusman',
  shape,
  body,
  accent,
  eye: opts.eye ?? 0xb23a33,
  size: opts.size ?? 1,
  boss: opts.boss ?? false,
  sheetScale: opts.sheetScale ?? 1,
  weapon: opts.weapon ?? 'none',
});

export const HERO_VISUAL: UnitVisual = {
  assetId: 'kahraman',
  category: 'kahraman',
  shape: 'biped',
  body: 0x3c5a8c,
  accent: 0x8b5a34,
  eye: 0x1b1626,
  head: 0xe8c9a0,
  size: 1,
  boss: false,
  sheetScale: 1,
  weapon: 'sword',
};

/** core EnemyDef.id → görünüm */
export const ENEMY_VISUALS: Readonly<Record<string, UnitVisual>> = {
  rat: U('fare', 'quad', 0x7a6a62, 0xd99a9a, { size: 0.7, eye: 0xff4a3a }),
  skeleton: U('iskelet', 'biped', 0xf4eedc, 0x8a6a4a, { eye: 0x1b1626, weapon: 'sword' }),
  cryptWarden: U('iskelet_boss', 'biped', 0xe8dfc8, 0x9a5a3a, { size: 1.5, boss: true, eye: 0xb48aff, weapon: 'sword' }),

  goblin: U('goblin', 'biped', 0x5c8f3e, 0x8b5a34, { size: 0.85, eye: 0xf2d24a, weapon: 'club' }),
  goblinArcher: U('goblin_okcu', 'biped', 0x6f9e4a, 0x5e3b26, { size: 0.85, eye: 0xf2d24a, weapon: 'bow' }),
  wolf: U('kurt', 'quad', 0x7d7468, 0x4a4038, { size: 1.05, eye: 0xf2d24a }),
  goblinChief: U('goblin_boss', 'biped', 0x4f8a36, 0x9a6a3a, { size: 1.55, boss: true, eye: 0xf28c28, weapon: 'club' }),

  zombie: U('zombi', 'biped', 0x8a9a7a, 0x5a5048, { eye: 0xd8e88a, weapon: 'none' }),
  ghost: U('hayalet', 'ghost', 0x7fd6a8, 0x5fb08a, { eye: 0x1b1626 }),
  necromancer: U('nekromant', 'robed', 0x6b4a9c, 0x3a2e3f, { eye: 0x7fd6a8, sheetScale: 0.7, weapon: 'staff' }),
  lich: U('nekromant', 'robed', 0x5a3a8c, 0x2a2330, { size: 1.5, boss: true, eye: 0x7fd6a8, weapon: 'staff' }),

  bandit: U('haydut', 'biped', 0x5e3b26, 0x3a2e3f, { eye: 0x1b1626, head: 0xd8b48a, weapon: 'dagger' }),
  knight: U('sovalye', 'biped', 0x9fb4c7, 0x6a7a8a, { size: 1.05, eye: 0x1b1626, weapon: 'sword' }),
  crossbowman: U('arbaletci', 'biped', 0x5c6a3e, 0x5e3b26, { eye: 0x1b1626, head: 0xd8b48a, weapon: 'crossbow' }),
  banditLord: U('sovalye_boss', 'biped', 0x2a2330, 0xb23a33, { size: 1.6, boss: true, eye: 0xf28c28, weapon: 'sword' }),

  kobold: U('kobold', 'biped', 0xc0582e, 0x8b5a34, { size: 0.8, eye: 0xf2d24a, weapon: 'dagger' }),
  dragonWhelp: U('ejderha_yavrusu', 'dragon', 0xb23a33, 0xe2b94a, { size: 0.9, eye: 0xf2d24a }),
  dragon: U('ejderha', 'dragon', 0x9a2a28, 0xe2b94a, { size: 2.1, boss: true, eye: 0xf2d24a }),
};

const FALLBACK_ENEMY = U(null, 'biped', 0x9a7a8a, 0x5a4a52);

export function enemyVisual(defId: string): UnitVisual {
  return ENEMY_VISUALS[defId] ?? FALLBACK_ENEMY;
}

// ---------------------------------------------------------------------------
// Eşya ikonları (docs/codex/06): core baseId → ikon id

export const ICON_BY_BASE: Readonly<Record<string, string>> = {
  shortSword: 'kisa_kilic',
  mace: 'uzun_kilic',
  battleAxe: 'balta',
  leatherCap: 'deri_kask',
  ironHelm: 'demir_kask',
  knightHelm: 'celik_migfer',
  leatherArmor: 'deri_zirh',
  chainMail: 'zincir_zirh',
  plateArmor: 'plaka_zirh',
  leatherGloves: 'deri_eldiven',
  chainGloves: 'zincir_eldiven',
  ironGauntlets: 'plaka_eldiven',
  leatherBoots: 'deri_cizme',
  ironBoots: 'demir_cizme',
  knightGreaves: 'celik_cizme',
  copperRing: 'bakir_yuzuk',
  silverRing: 'gumus_yuzuk',
  goldRing: 'altin_yuzuk',
  boneNecklace: 'kemik_kolye',
  silverAmulet: 'gumus_kolye',
  rubyAmulet: 'tilsim_kolye',
};

/** core MaterialId → ikon id */
export const MATERIAL_ICON: Readonly<Record<string, string>> = {
  wood: 'odun',
  stone: 'tas',
  bone: 'kemik',
  ironOre: 'demir_cevheri',
  soulEssence: 'ruh_ozu',
  steel: 'celik',
  dragonScale: 'ejderha_pulu',
};

/** Nadirlik renkleri (sayı) — Pixi efektleri için; UI core RARITY_COLORS kullanır. */
export const RARITY_HEX: readonly number[] = [0xb8bcc2, 0x4caf50, 0x3f7fd6, 0x9b5de5, 0xf28c28];
