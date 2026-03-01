import type { TuzakTipi } from './types';

export const PEER_PORT = 9000;
export const HARITA_G = 1600;
export const HARITA_Y = 1200;
export const TILE = 40;
export const KAHRAMAN_HIZ = 190;
export const DUSMAN_HIZ = 58;
export const DUSMAN_SPAWN_MS = 3500;

export const TUZAK_MALIYET: Record<TuzakTipi, number> = {
    fire: 1, ice: 1, wall: 2, light: 1,
};
export const TUZAK_HASAR: Record<TuzakTipi, number> = {
    fire: 60, ice: 0, wall: 0, light: 45,
};
export const TUZAK_RENK: Record<TuzakTipi, number> = {
    fire: 0xff4400, ice: 0x44aaff, wall: 0x886644, light: 0xffee44,
};
export const TUZAK_EMOJI: Record<TuzakTipi, string> = {
    fire: '🔥', ice: '❄️', wall: '🧱', light: '💡',
};
/** Tuzak ömüleri (ms) — undefined ise sonsuz */
export const TUZAK_SURE: Record<TuzakTipi, number | undefined> = {
    fire: 12_000,
    ice: 10_000,
    wall: undefined,
    light: undefined,
};

export const ANAHTAR_SURE = 15_000;
export const ANAHTAR_SPAWN_MIN = 8_000;
export const ANAHTAR_SPAWN_MAX = 20_000;
export const KAPI_RENK = 0x8b4513; // Kahverengi
export const KAPI_KILIT_RENK = 0x333333;
export const ANAHTAR_RENK = 0xffd700; // Altın sarısı
