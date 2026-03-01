import { TILE, HARITA_G, HARITA_Y } from './constants';

export const T_OT = 0;
export const T_YOL = 1;
export const T_TAS = 2;
export const T_SU = 3;
export const T_KAYA = 4;

export type TileTipi = 0 | 1 | 2 | 3 | 4;
export type HaritaGrid = TileTipi[][];

export function haritaOlustur(): HaritaGrid {
    const SATIRLAR = HARITA_Y / TILE;  // 30
    const SUTUNLAR = HARITA_G / TILE;  // 40
    const g = Array.from({ length: SATIRLAR }, () =>
        Array<TileTipi>(SUTUNLAR).fill(T_OT)
    );

    function doldur(tip: TileTipi, x1: number, y1: number, x2: number, y2: number) {
        for (let r = y1; r < y2; r++)
            for (let c = x1; c < x2; c++)
                if (r >= 0 && r < SATIRLAR && c >= 0 && c < SUTUNLAR)
                    g[r][c] = tip;
    }

    // Su köşeleri
    doldur(T_SU, 0, 0, 5, 5); doldur(T_SU, 35, 0, 40, 5);
    doldur(T_SU, 0, 25, 5, 30); doldur(T_SU, 35, 25, 40, 30);
    // İç su gölcükleri
    doldur(T_SU, 10, 10, 13, 13); doldur(T_SU, 27, 17, 30, 20);
    // Merkez taş meydan
    doldur(T_TAS, 16, 11, 24, 19);
    // Yollar
    doldur(T_YOL, 0, 13, 40, 17);
    doldur(T_YOL, 18, 0, 22, 30);
    // Kaya engelleri
    ([
        [6, 6], [7, 6], [6, 7], [32, 6], [33, 6], [33, 7],
        [6, 22], [7, 23], [6, 23], [32, 22], [33, 22], [32, 23],
        [11, 7], [12, 7], [12, 8], [26, 20], [27, 20], [27, 21],
        [14, 18], [15, 18], [24, 10], [25, 10], [25, 11],
        [8, 12], [8, 13], [30, 15], [30, 16],
    ] as [number, number][]).forEach(([c, r]) => doldur(T_KAYA, c, r, c + 1, r + 1));

    return g as HaritaGrid;
}

export const HARITA_GRID: HaritaGrid = haritaOlustur();
