// ── Ortak tip tanımları ────────────────────────────

export type TuzakTipi = 'fire' | 'ice' | 'wall' | 'light';
export type Rol = 'guardian' | 'hero';

export interface KahramanDurum {
    x: number;
    y: number;
    can: number;
    enerji: number;
}

export interface Dusman {
    id: string;
    x: number;
    y: number;
    can: number;
}

export interface Tuzak {
    id: string;
    x: number;
    y: number;
    tip: TuzakTipi;
    aktif: boolean;
    sureBitis?: number;   // timestamp — undefined ise sonsuz
}

export interface OyunDurumu {
    kahraman: KahramanDurum;
    dusmanlar: Dusman[];
    tuzaklar: Tuzak[];
    puan: number;
    tick: number;
}

// P2P mesaj tipleri
export type P2PMesaj =
    | { type: 'ping'; id: number }
    | { type: 'pong'; id: number }
    | { type: 'state'; payload: OyunDurumu }
    | { type: 'hero_hareket'; x: number; y: number }
    | { type: 'tuzak_koy'; tuzak: Tuzak };
