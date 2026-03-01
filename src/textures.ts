import { HARITA_G, HARITA_Y, TILE } from './constants';
import { HARITA_GRID, T_SU, T_KAYA } from './map';

/** Tüm sprite ve tile texture'larını scene.add.graphics() ile üretir. */
export function textureUret(scene: Phaser.Scene): void {

    function g() { return scene.add.graphics(); }

    // ── Kahraman (32×36) ──────────────────────────────────────
    if (!scene.textures.exists('kahraman')) {
        const gr = g();
        gr.fillStyle(0x000000, 0.25); gr.fillEllipse(16, 34, 24, 6);
        gr.fillStyle(0x2244aa); gr.fillRect(10, 22, 5, 10); gr.fillRect(17, 22, 5, 10);
        gr.fillStyle(0x1a1a2e); gr.fillRect(9, 30, 6, 4); gr.fillRect(17, 30, 7, 4);
        gr.fillStyle(0xee6622); gr.fillRoundedRect(7, 10, 18, 14, 4);
        gr.fillStyle(0xcc4400, 0.8); gr.fillRect(7, 16, 18, 2);
        gr.fillStyle(0xee6622); gr.fillRoundedRect(3, 11, 6, 8, 3);
        gr.fillStyle(0xee6622); gr.fillRoundedRect(23, 11, 6, 8, 3);
        gr.fillStyle(0xcc4400); gr.fillRoundedRect(8, 3, 16, 10, 5);
        gr.fillStyle(0xf4c28a); gr.fillRoundedRect(10, 6, 12, 8, 3);
        gr.fillStyle(0x1a1a2e); gr.fillCircle(13, 9, 2); gr.fillCircle(19, 9, 2);
        gr.fillStyle(0xffffff, 0.8); gr.fillCircle(14, 8, 0.8); gr.fillCircle(20, 8, 0.8);
        gr.generateTexture('kahraman', 32, 36); gr.destroy();
    }

    // ── Düşman (28×28) ────────────────────────────────────────
    if (!scene.textures.exists('dusman')) {
        const gr = g();
        gr.fillStyle(0x000000, 0.3); gr.fillEllipse(14, 27, 20, 5);
        gr.fillStyle(0x4a0a6a); gr.fillEllipse(14, 14, 26, 22);
        gr.fillStyle(0x7a1aaa, 0.6); gr.fillEllipse(14, 10, 18, 10);
        gr.fillStyle(0x2a0a3a);
        for (let i = 0; i < 4; i++) { gr.fillTriangle(4 + i * 6, 22, 8 + i * 6, 22, 6 + i * 6, 27); }
        gr.fillStyle(0xff0000); gr.fillCircle(9, 11, 4); gr.fillCircle(19, 11, 4);
        gr.fillStyle(0xff4444); gr.fillCircle(9, 11, 2.5); gr.fillCircle(19, 11, 2.5);
        gr.fillStyle(0xffaaaa); gr.fillCircle(10, 10, 1); gr.fillCircle(20, 10, 1);
        gr.fillStyle(0x220022);
        gr.fillTriangle(6, 6, 3, 0, 9, 3); gr.fillTriangle(22, 6, 19, 3, 25, 0);
        gr.generateTexture('dusman', 28, 28); gr.destroy();
    }

    // ── Tuzak: Ateş (36×36) ───────────────────────────────────
    if (!scene.textures.exists('tuzak_fire')) {
        const gr = g();
        gr.fillStyle(0x3a1a00, 0.9); gr.fillRoundedRect(4, 24, 28, 8, 3);
        gr.lineStyle(1, 0xff6600, 0.6); gr.strokeRoundedRect(4, 24, 28, 8, 3);
        gr.fillStyle(0xff6600, 0.6); gr.fillEllipse(18, 18, 20, 22);
        gr.fillStyle(0xff4400, 0.9); gr.fillEllipse(18, 19, 15, 18);
        gr.fillStyle(0xffaa00, 0.9); gr.fillEllipse(18, 21, 10, 13);
        gr.fillStyle(0xffee44, 1); gr.fillEllipse(18, 24, 6, 8);
        gr.fillStyle(0xffffff, 0.8);
        gr.fillCircle(12, 10, 1.5); gr.fillCircle(25, 8, 1); gr.fillCircle(10, 16, 1);
        gr.generateTexture('tuzak_fire', 36, 36); gr.destroy();
    }

    // ── Tuzak: Buz (36×36) ────────────────────────────────────
    if (!scene.textures.exists('tuzak_ice')) {
        const gr = g();
        gr.fillStyle(0x001a3a, 0.9); gr.fillRoundedRect(4, 26, 28, 8, 3);
        gr.lineStyle(1, 0x44aaff, 0.7); gr.strokeRoundedRect(4, 26, 28, 8, 3);
        gr.fillStyle(0x88ddff, 0.5);
        gr.fillTriangle(18, 2, 30, 18, 18, 22); gr.fillTriangle(18, 2, 6, 18, 18, 22);
        gr.fillStyle(0xaaeeff, 0.8);
        gr.fillTriangle(18, 6, 28, 16, 18, 20); gr.fillTriangle(18, 6, 8, 16, 18, 20);
        gr.fillStyle(0xffffff, 0.9);
        gr.fillTriangle(18, 8, 24, 16, 18, 18); gr.fillTriangle(18, 8, 12, 16, 18, 18);
        gr.lineStyle(1.5, 0xffffff, 0.6);
        gr.moveTo(18, 0); gr.lineTo(18, 24); gr.strokePath();
        gr.moveTo(5, 12); gr.lineTo(31, 12); gr.strokePath();
        gr.fillStyle(0xffffff, 0.5); gr.fillCircle(10, 5, 1.5); gr.fillCircle(26, 5, 1.5);
        gr.generateTexture('tuzak_ice', 36, 36); gr.destroy();
    }

    // ── Tuzak: Duvar (40×36) ──────────────────────────────────
    if (!scene.textures.exists('tuzak_wall')) {
        const gr = g();
        gr.fillStyle(0x667788); gr.fillRect(2, 4, 36, 30);
        gr.fillStyle(0x445566);
        [4, 14, 24].forEach(y => gr.fillRect(2, y, 36, 2));
        [2, 12, 22, 32].forEach(x => gr.fillRect(x, 4, 2, 10));
        [7, 17, 27, 37].forEach(x => gr.fillRect(x, 14, 2, 10));
        [2, 12, 22, 32].forEach(x => gr.fillRect(x, 24, 2, 10));
        gr.fillStyle(0xaabbcc, 0.25); gr.fillRect(2, 4, 36, 4);
        gr.fillStyle(0x000000, 0.2); gr.fillRect(2, 30, 36, 4); gr.fillRect(36, 4, 2, 30);
        gr.generateTexture('tuzak_wall', 40, 36); gr.destroy();
    }

    // ── Tuzak: Işık (36×36) ───────────────────────────────────
    if (!scene.textures.exists('tuzak_light')) {
        const gr = g();
        gr.fillStyle(0xffee44, 0.15); gr.fillTriangle(18, 10, 4, 34, 32, 34);
        gr.fillStyle(0xffee44, 0.25); gr.fillTriangle(18, 10, 8, 34, 28, 34);
        gr.fillStyle(0x444400); gr.fillRect(14, 28, 8, 6);
        gr.lineStyle(1, 0x888800); gr.strokeRect(14, 28, 8, 6);
        gr.fillStyle(0x666600); gr.fillRect(13, 31, 10, 2);
        gr.fillStyle(0xffee44, 0.9); gr.fillCircle(18, 18, 10);
        gr.fillStyle(0xffffff, 0.8); gr.fillCircle(15, 14, 4);
        gr.lineStyle(2, 0xffee44, 0.7);
        [[18, 4, 18, 8], [4, 18, 8, 18], [28, 18, 32, 18], [18, 28, 18, 32], [8, 8, 11, 11], [28, 8, 25, 11]]
            .forEach(([x1, y1, x2, y2]) => { gr.moveTo(x1, y1); gr.lineTo(x2, y2); gr.strokePath(); });
        gr.generateTexture('tuzak_light', 36, 36); gr.destroy();
    }

    // ── Zemin tile'ları (40×40) ───────────────────────────────
    if (!scene.textures.exists('tile_ot')) {
        const gr = g();
        gr.fillStyle(0x1a3a1a); gr.fillRect(0, 0, 40, 40);
        [[5, 8], [12, 3], [20, 15], [30, 7], [8, 25], [35, 20], [18, 30], [3, 35], [28, 32], [14, 18]]
            .forEach(([x, y]) => {
                gr.fillStyle(0x224422, 0.7); gr.fillRect(x, y, 3, 5);
                gr.fillStyle(0x2a5a2a, 0.5); gr.fillRect(x + 1, y, 1, 4);
            });
        gr.generateTexture('tile_ot', 40, 40); gr.destroy();
    }

    if (!scene.textures.exists('tile_yol')) {
        const gr = g();
        gr.fillStyle(0x5a3a1a); gr.fillRect(0, 0, 40, 40);
        [[4, 6], [14, 2], [24, 10], [34, 5], [2, 20], [18, 28], [30, 22], [8, 34]].forEach(([x, y]) => {
            gr.fillStyle(0x4a2e12, 0.6); gr.fillRoundedRect(x, y, 5, 4, 2);
        });
        gr.generateTexture('tile_yol', 40, 40); gr.destroy();
    }

    if (!scene.textures.exists('tile_tas')) {
        const gr = g();
        gr.fillStyle(0x505a60); gr.fillRect(0, 0, 40, 40);
        gr.fillStyle(0x404850, 0.8);
        gr.fillRect(0, 0, 19, 19); gr.fillRect(21, 21, 19, 19);
        gr.fillStyle(0x606a70, 0.5);
        gr.fillRect(0, 20, 40, 2); gr.fillRect(20, 0, 2, 40);
        gr.generateTexture('tile_tas', 40, 40); gr.destroy();
    }

    if (!scene.textures.exists('tile_su')) {
        const gr = g();
        gr.fillStyle(0x0a2a4a); gr.fillRect(0, 0, 40, 40);
        gr.lineStyle(1.5, 0x1a5a8a, 0.8);
        [8, 18, 28].forEach(y => {
            gr.moveTo(0, y);
            gr.lineTo(8, y - 2); gr.lineTo(16, y + 2); gr.lineTo(24, y - 2); gr.lineTo(32, y + 2); gr.lineTo(40, y);
            gr.strokePath();
        });
        gr.fillStyle(0x1a6aaa, 0.15); gr.fillRect(0, 0, 40, 40);
        gr.generateTexture('tile_su', 40, 40); gr.destroy();
    }

    if (!scene.textures.exists('tile_kaya')) {
        const gr = g();
        gr.fillStyle(0x2a2a2a); gr.fillRect(0, 0, 40, 40);
        gr.fillStyle(0x4a4a4a); gr.fillRoundedRect(4, 6, 32, 28, 8);
        gr.fillStyle(0x5a5a5a, 0.6); gr.fillRoundedRect(4, 6, 32, 14, 8);
        gr.lineStyle(1, 0x222222, 0.8);
        gr.moveTo(14, 10); gr.lineTo(18, 20); gr.lineTo(14, 30); gr.strokePath();
        gr.moveTo(24, 8); gr.lineTo(22, 18); gr.lineTo(28, 28); gr.strokePath();
        gr.fillStyle(0xffffff, 0.06); gr.fillRoundedRect(8, 8, 20, 8, 4);
        gr.generateTexture('tile_kaya', 40, 40); gr.destroy();
    }

    // ── Kapı (36x36) ──────────────────────────────────────────
    if (!scene.textures.exists('kapi')) {
        const gr = g();
        gr.fillStyle(0x3e2723); // Koyu kahverengi taban
        gr.fillRoundedRect(2, 2, 32, 34, 4);
        gr.fillStyle(0x5d4037); // Tahta çizgileri
        for (let i = 0; i < 4; i++) {
            gr.fillRect(4 + i * 8, 2, 2, 34);
        }
        gr.fillStyle(0x212121); // Kilit mekanizması arkası
        gr.fillCircle(18, 18, 6);
        gr.fillStyle(0xffeb3b); // Sarı kilit deliği çevresi
        gr.fillCircle(18, 18, 4);
        gr.fillStyle(0x000000); // Kilit deliği kara delik
        gr.fillRect(17, 16, 2, 6);
        gr.fillCircle(18, 16, 2);
        gr.generateTexture('kapi', 36, 36); gr.destroy();
    }

    // ── Anahtar (24x24) ───────────────────────────────────────
    if (!scene.textures.exists('anahtar')) {
        const gr = g();
        gr.lineStyle(3, 0xffd700); // Altın rengi
        // Halka kısmı
        gr.strokeCircle(6, 12, 4);
        // Gövde kısmı
        gr.moveTo(10, 12); gr.lineTo(22, 12); gr.strokePath();
        // Dişli kısmı
        gr.moveTo(18, 12); gr.lineTo(18, 16); gr.strokePath();
        gr.moveTo(21, 12); gr.lineTo(21, 16); gr.strokePath();
        gr.generateTexture('anahtar', 24, 24); gr.destroy();
    }
}

/** Tile texture adları indeks olarak */
export const TILE_TEXTURE = ['tile_ot', 'tile_yol', 'tile_tas', 'tile_su', 'tile_kaya'] as const;

/** Haritayı sahneye çizer */
export function zeminCiz(scene: Phaser.Scene): void {
    HARITA_GRID.forEach((row, r) => {
        row.forEach((tip, c) => {
            scene.add.image(c * TILE + TILE / 2, r * TILE + TILE / 2, TILE_TEXTURE[tip]);
        });
    });
    const border = scene.add.graphics();
    border.lineStyle(4, 0x44aa44, 0.8);
    border.strokeRect(2, 2, HARITA_G - 4, HARITA_Y - 4);
}
