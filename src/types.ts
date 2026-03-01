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

export interface Anahtar {
    id: string;
    x: number;
    y: number;
    sureBitis: number;
}

export interface OyunDurumu {
    kahraman: KahramanDurum;
    dusmanlar: Dusman[];
    tuzaklar: Tuzak[];
    anahtarlar: Anahtar[];
    toplananAnahtar: number;
    kapi: { x: number; y: number } | null;
    puan: number;
    tick: number;
    oyunAktif: boolean;
}

// P2P mesaj tipleri
export type P2PMesaj =
    | { type: 'ping'; id: number }
    | { type: 'pong'; id: number }
    | { type: 'state'; payload: OyunDurumu }
    | { type: 'hero_hareket'; x: number; y: number }
    | { type: 'tuzak_koy'; tuzak: Tuzak }
    | { type: 'anahtar_alindi'; id: string }
    | { type: 'level_bitti'; sonuc: 'kazandi' | 'kaybetti' };
