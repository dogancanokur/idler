/**
 * Arayüz asset'leri (public/assets/ui/*, docs/codex/07-arayuz.md) için CSS değişkenleri + sınıflar.
 * Manifest'te olmayan grup için sınıf eklenmez → saf CSS yedeği kullanılır.
 * Saf fonksiyon (DOM yok) — testlenebilir.
 */
import type { AssetManifest } from '../render/manifest';

export interface UiSkin {
  /** kök elemana eklenecek sınıflar (ör. "ui-panel ui-btn") */
  className: string;
  /** kök elemana inline yazılacak CSS değişkenleri */
  vars: Record<string, string>;
}

const GROUPS: ReadonlyArray<{ cls: string; files: ReadonlyArray<readonly [string, string]> }> = [
  { cls: 'ui-panel', files: [['--img-panel', 'panel_cerceve'], ['--img-panel-ic', 'panel_ic']] },
  {
    cls: 'ui-btn',
    files: [
      ['--img-btn', 'btn_normal'],
      ['--img-btn-hover', 'btn_hover'],
      ['--img-btn-pressed', 'btn_pressed'],
      ['--img-btn-disabled', 'btn_disabled'],
    ],
  },
  {
    cls: 'ui-rar',
    files: [
      ['--img-rar0', 'nadirlik_siradan'],
      ['--img-rar1', 'nadirlik_kaliteli'],
      ['--img-rar2', 'nadirlik_nadir'],
      ['--img-rar3', 'nadirlik_destansi'],
      ['--img-rar4', 'nadirlik_efsanevi'],
      ['--img-slot', 'slot_bos'],
    ],
  },
  {
    cls: 'ui-bars',
    files: [
      ['--img-bar-bg', 'bar_zemin'],
      ['--img-bar-hp', 'bar_hp_dolgu'],
      ['--img-bar-xp', 'bar_xp_dolgu'],
      ['--img-bar-rec', 'bar_iyilesme_dolgu'],
    ],
  },
];

export function uiSkin(manifest: AssetManifest | null, baseUrl: string): UiSkin {
  const classes: string[] = [];
  const vars: Record<string, string> = {};
  if (!manifest) return { className: '', vars };
  const b = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  for (const g of GROUPS) {
    // Grubun tamamı varsa etkinleştir (yarım set karışık görünür)
    if (!g.files.every(([, id]) => manifest.hasImage('ui', id))) continue;
    classes.push(g.cls);
    for (const [v, id] of g.files) vars[v] = `url("${b}assets/ui/${id}.png")`;
  }
  return { className: classes.join(' '), vars };
}
