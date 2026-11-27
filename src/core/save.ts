import { newGame, type GameState } from './state';

/** Kayıt dosyası zarfı */
export interface SaveFile {
  version: number;
  savedAt: number;
  state: GameState;
}

/** migrations[i]: sürüm (i+1) -> (i+2). Yeni sürümde sona ekle, asla eskisini değiştirme. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Migration = (state: any) => any;

export const MIGRATIONS: readonly Migration[] = [];

export const SAVE_VERSION = MIGRATIONS.length + 1;

export function serialize(state: GameState, savedAt: number, version = SAVE_VERSION): string {
  const file: SaveFile = { version, savedAt, state };
  return JSON.stringify(file);
}

export class SaveError extends Error {}

/**
 * Kayıt metnini GameState'e çevirir. Eski sürümler sırayla göç ettirilir.
 * Eksik üst düzey alanlar yeni oyun varsayılanlarıyla doldurulur.
 */
export function deserialize(
  json: string,
  migrations: readonly Migration[] = MIGRATIONS,
): { state: GameState; savedAt: number; version: number } {
  let file: unknown;
  try {
    file = JSON.parse(json);
  } catch {
    throw new SaveError('Kayıt okunamadı (geçersiz JSON)');
  }
  if (!file || typeof file !== 'object') throw new SaveError('Kayıt biçimi geçersiz');
  const f = file as Partial<SaveFile>;
  const current = migrations.length + 1;
  if (typeof f.version !== 'number' || f.version < 1) throw new SaveError('Kayıt sürümü yok');
  if (f.version > current) throw new SaveError(`Kayıt daha yeni bir sürümden (${f.version} > ${current})`);
  if (!f.state || typeof f.state !== 'object') throw new SaveError('Kayıtta oyun durumu yok');
  let s: unknown = f.state;
  for (let v = f.version; v < current; v++) s = migrations[v - 1]!(s);
  const defaults = newGame(0, 0) as unknown as Record<string, unknown>;
  const st = s as Record<string, unknown>;
  for (const k of Object.keys(defaults)) if (st[k] === undefined) st[k] = defaults[k];
  return { state: st as unknown as GameState, savedAt: typeof f.savedAt === 'number' ? f.savedAt : 0, version: f.version };
}
