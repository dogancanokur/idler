import { describe, expect, it } from 'vitest';
import { actions, catchUp, deserialize, newGame, SAVE_VERSION, SaveError, serialize, step, type Migration } from '../src/core';

describe('kayıt', () => {
  it('serialize/deserialize gidiş-dönüş eşit', () => {
    const s = newGame(8);
    actions.enterDungeon(s, 'cellar');
    catchUp(s, 20 * 60_000);
    const json = serialize(s, 1234);
    const { state, savedAt, version } = deserialize(json);
    expect(savedAt).toBe(1234);
    expect(version).toBe(SAVE_VERSION);
    expect(state).toEqual(s);
  });

  it('yükleme sonrası simülasyon aynı şekilde devam eder (RNG durumu korunur)', () => {
    const s = newGame(8);
    actions.enterDungeon(s, 'cellar');
    catchUp(s, 5 * 60_000);
    const loaded = deserialize(serialize(s, 0)).state;
    for (let i = 0; i < 3000; i++) {
      step(s, 100);
      step(loaded, 100);
    }
    expect(JSON.stringify(loaded)).toBe(JSON.stringify(s));
  });

  it('migration zinciri uygulanır', () => {
    const s = newGame(1);
    const old = JSON.parse(serialize(s, 5, 1));
    delete old.state.settings;
    old.state.gold = 10;
    const migrations: Migration[] = [
      (st) => ({ ...st, gold: st.gold * 2 }), // v1 -> v2
      (st) => ({ ...st, gold: st.gold + 1 }), // v2 -> v3
    ];
    const { state } = deserialize(JSON.stringify(old), migrations);
    expect(state.gold).toBe(21);
    // eksik alan varsayılanla doldurulur
    expect(state.settings.autoReenter).toBe(true);
  });

  it('geçersiz kayıtlar hata verir', () => {
    expect(() => deserialize('not json')).toThrow(SaveError);
    expect(() => deserialize('{}')).toThrow(SaveError);
    expect(() => deserialize(JSON.stringify({ version: 999, savedAt: 0, state: {} }))).toThrow(SaveError);
    expect(() => deserialize(JSON.stringify({ version: 1, savedAt: 0 }))).toThrow(SaveError);
  });
});
