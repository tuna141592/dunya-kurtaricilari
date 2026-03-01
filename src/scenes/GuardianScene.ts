import Phaser from 'phaser';
import {
    HARITA_G, HARITA_Y, TILE,
    DUSMAN_HIZ, DUSMAN_SPAWN_MS,
    TUZAK_MALIYET, TUZAK_RENK, TUZAK_SURE,
    ANAHTAR_SPAWN_MIN, ANAHTAR_SPAWN_MAX, ANAHTAR_SURE
} from '../constants';
import { T_SU, T_KAYA, HARITA_GRID } from '../map';
import { textureUret, zeminCiz } from '../textures';
import { hudEnerjiGuncelle, hudPuanGuncelle } from '../ui/hud';
import { drawHealthBar } from '../ui/healthbar';
import type { OyunDurumu, Tuzak, TuzakTipi, P2PMesaj, Dusman, Anahtar } from '../types';

type GonderFn = (v: P2PMesaj) => void;

interface DusmanObj {
    sprite: Phaser.GameObjects.Image;
    healthBar: Phaser.GameObjects.Graphics;
}

interface DusmanEfekt {
    slowUntil: number;    // timestamp — karlı süre
    fireDmgAt: number;    // timestamp — ateş hasarı sonraki zamanı
}

// Hasar sabitleri
const ATESH_HASAR = 18;   // HP/vuruş
const ATESH_ARALIK = 600;  // ms — ateş darbe aralığı
const BUZ_HASAR = 8;    // HP/vuruş
const BUZ_ARALIK = 800;  // ms
const BUZ_YAVAS_SURE = 2500; // ms — yavaşlama süresi
const BUZ_YAVAS_KATSAYI = 0.3; // hız çarpanı
const HASAR_MESAFE = 30;   // piksel — tuzak temas menzili
const DUSMAN_RADIUS = 14;   // piksel — engel çarpışma yarıçapı

export class KoruyucuScene extends Phaser.Scene {
    private kahramanSprite!: Phaser.GameObjects.Image;
    private kahramanHalka!: Phaser.GameObjects.Graphics;
    private kapiSprite!: Phaser.GameObjects.Image;
    private dusmanlar: Record<string, DusmanObj> = {};
    private dusmanEfektler: Record<string, DusmanEfekt> = {};
    private tuzakSpritelar: Record<string, { sprite: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Graphics }> = {};
    private anahtarSpritelar: Record<string, Phaser.GameObjects.Image> = {};

    constructor(
        private readonly gonder: GonderFn,
        private readonly durum: OyunDurumu,
        private readonly getTuzak: () => TuzakTipi,
    ) {
        super({ key: 'KoruyucuScene' });
    }

    create(): void {
        textureUret(this);

        const zoom = Math.min(
            this.scale.width / HARITA_G,
            this.scale.height / HARITA_Y,
        ) * 0.92;
        this.cameras.main.setZoom(zoom);
        this.cameras.main.centerOn(HARITA_G / 2, HARITA_Y / 2);

        zeminCiz(this);

        this.kahramanSprite = this.add.image(
            this.durum.kahraman.x, this.durum.kahraman.y, 'kahraman',
        ).setScale(0.8).setDepth(5);
        this.kahramanHalka = this.add.graphics().setDepth(4);
        this._halkaGuncelle(this.durum.kahraman.x, this.durum.kahraman.y);

        // Tıklama → tuzak koy
        this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) =>
            this._tuzakKoy(ptr.worldX, ptr.worldY),
        );

        // Kapı Spawn
        this._kapiSpawn();

        // Anahtar Spawn Timer
        this._anahtarSpawnTimerKur();

        // Düşman spawn
        this.time.addEvent({
            delay: DUSMAN_SPAWN_MS, loop: true,
            callback: this._dusmanSpawn, callbackScope: this,
        });

        // State gönder (80 ms)
        this.time.addEvent({
            delay: 80, loop: true,
            callback: () => {
                if (!this.durum.oyunAktif) return;
                this.durum.tick++;
                this.gonder({ type: 'state', payload: this.durum });
            },
        });
    }

    kahramanGuncelle(x: number, y: number): void {
        this.kahramanSprite?.setPosition(x, y);
        this._halkaGuncelle(x, y);
    }

    // ── Yardımcılar ─────────────────────────────────────────────

    private _halkaGuncelle(x: number, y: number): void {
        this.kahramanHalka.clear();
        this.kahramanHalka.lineStyle(2, 0xff8c6a, 0.6);
        this.kahramanHalka.strokeCircle(x, y, 20);
    }

    /** Verilen nokta engel tile'ı mı? (su, kaya, duvar tuzağı) */
    private _isBlocked(x: number, y: number): boolean {
        const col = Math.floor(x / TILE);
        const row = Math.floor(y / TILE);
        if (row < 0 || row >= HARITA_GRID.length || col < 0 || col >= HARITA_GRID[0].length) return true;
        const tip = HARITA_GRID[row][col];
        if (tip === T_SU || tip === T_KAYA) return true;
        // Duvar tuzakları da engel
        for (const t of this.durum.tuzaklar) {
            if (t.tip === 'wall' && Math.abs(t.x - x) < TILE * 0.6 && Math.abs(t.y - y) < TILE * 0.6) return true;
        }
        return false;
    }

    /** Haritada rastgele boş bir yer bul (su, kaya veya tuzak olmayan) */
    private _rastgeleBosYerBul(): { x: number; y: number } | null {
        let deneme = 0;
        while (deneme < 100) {
            deneme++;
            const c = Phaser.Math.Between(1, (HARITA_G / TILE) - 2);
            const r = Phaser.Math.Between(1, (HARITA_Y / TILE) - 2);
            const x = c * TILE + TILE / 2;
            const y = r * TILE + TILE / 2;
            if (!this._isBlocked(x, y)) {
                return { x, y };
            }
        }
        return null; // bulamadı
    }

    private _kapiSpawn(): void {
        const yer = this._rastgeleBosYerBul();
        if (yer) {
            this.durum.kapi = { x: yer.x, y: yer.y };
            this.kapiSprite = this.add.image(yer.x, yer.y, 'kapi').setDepth(4);
        }
    }

    private _anahtarSpawnTimerKur(): void {
        const gecikme = Phaser.Math.Between(ANAHTAR_SPAWN_MIN, ANAHTAR_SPAWN_MAX);
        this.time.delayedCall(gecikme, () => {
            if (this.durum.oyunAktif) {
                this._anahtarSpawn();
                this._anahtarSpawnTimerKur();
            }
        });
    }

    private _anahtarSpawn(): void {
        if (this.durum.anahtarlar.length >= 3) return; // Aynı anda 3'ten fazla anahtar olmasın
        if (this.durum.toplananAnahtar >= 3) return; // Zaten hepsi toplandıysa çıkmasın

        const yer = this._rastgeleBosYerBul();
        if (yer) {
            const id = `a_${Date.now()}`;
            const anahtar: Anahtar = {
                id, x: yer.x, y: yer.y,
                sureBitis: Date.now() + ANAHTAR_SURE,
            };
            this.durum.anahtarlar.push(anahtar);
            const sprite = this.add.image(yer.x, yer.y, 'anahtar').setDepth(6);

            // Yukarı aşağı tatlı bir animasyon eklenebilir
            this.tweens.add({
                targets: sprite, y: yer.y - 6,
                yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut'
            });
            this.anahtarSpritelar[id] = sprite;
        }
    }

    /** Düşmanı (dx,dy) yönünde hareket ettir, engellerde kaydır */
    private _hareketEt(d: Dusman, dx: number, dy: number, hiz: number, dt: number): void {
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 1) return;
        const vx = (dx / len) * hiz * dt;
        const vy = (dy / len) * hiz * dt;

        // Tam hareket
        if (!this._isBlocked(d.x + vx, d.y + vy)) {
            d.x += vx; d.y += vy; return;
        }
        // Yalnız X
        if (!this._isBlocked(d.x + vx, d.y)) {
            d.x += vx; return;
        }
        // Yalnız Y
        if (!this._isBlocked(d.x, d.y + vy)) {
            d.y += vy; return;
        }
        // Tamamen bloke — küçük rastgele itme (sıkışmayı önle)
        const kacis = (Date.now() % 1000) / 1000 * Math.PI * 2;
        d.x += Math.cos(kacis) * 0.5;
        d.y += Math.sin(kacis) * 0.5;
    }

    private _tuzakKoy(wx: number, wy: number): void {
        const tip = this.getTuzak();
        const maliyet = TUZAK_MALIYET[tip];
        if (this.durum.kahraman.enerji < maliyet) return;

        const tx = Math.round(wx / TILE) * TILE + TILE / 2;
        const ty = Math.round(wy / TILE) * TILE + TILE / 2;
        const col = Math.floor(tx / TILE);
        const row = Math.floor(ty / TILE);
        const tileTip = HARITA_GRID[row]?.[col];
        if (tileTip === T_SU || tileTip === T_KAYA) return;

        const sure = TUZAK_SURE[tip];
        const tuzak: Tuzak = {
            id: `t_${Date.now()}`, x: tx, y: ty, tip, aktif: true,
            sureBitis: sure !== undefined ? Date.now() + sure : undefined,
        };
        this.durum.tuzaklar.push(tuzak);
        this.durum.kahraman.enerji -= maliyet;

        const sprite = this.add.image(tx, ty, `tuzak_${tip}`).setDepth(3);
        const glow = this.add.graphics().setDepth(2);
        glow.fillStyle(TUZAK_RENK[tip], 0.15);
        glow.fillCircle(tx, ty, 22);
        this.tuzakSpritelar[tuzak.id] = { sprite, glow };

        this.gonder({ type: 'tuzak_koy', tuzak });
        hudEnerjiGuncelle(this.durum.kahraman.enerji);
    }

    private _dusmanSpawn(): void {
        const kenar = Phaser.Math.Between(0, 3);
        let sx: number, sy: number;
        if (kenar === 0) { sx = Phaser.Math.Between(20, HARITA_G - 20); sy = 20; }
        else if (kenar === 1) { sx = HARITA_G - 20; sy = Phaser.Math.Between(20, HARITA_Y - 20); }
        else if (kenar === 2) { sx = Phaser.Math.Between(20, HARITA_G - 20); sy = HARITA_Y - 20; }
        else { sx = 20; sy = Phaser.Math.Between(20, HARITA_Y - 20); }

        const d: Dusman = { id: `d_${Date.now()}`, x: sx, y: sy, can: 100 };
        this.durum.dusmanlar.push(d);

        const sprite = this.add.image(sx, sy, 'dusman').setScale(0.85).setDepth(10);
        const healthBar = this.add.graphics().setDepth(11);
        this.dusmanlar[d.id] = { sprite, healthBar };
        this.dusmanEfektler[d.id] = { slowUntil: 0, fireDmgAt: 0 };
        drawHealthBar(healthBar, sx, sy, d.can);
    }

    // ── Update ──────────────────────────────────────────────────

    update(): void {
        if (!this.durum.oyunAktif) return;

        const now = Date.now();
        const dt = 1 / 60;
        const { x: kx, y: ky } = this.durum.kahraman;
        const silinecekler: number[] = [];
        const silTuzak: number[] = [];
        const silAnahtar: number[] = [];

        // ── Kapı teması (Level Bitişi) ──────────────────────────
        if (this.durum.kapi && this.durum.toplananAnahtar >= 3) {
            const distKapi = Math.hypot(kx - this.durum.kapi.x, ky - this.durum.kapi.y);
            if (distKapi < 30) {
                this.durum.oyunAktif = false;
                this.gonder({ type: 'level_bitti', sonuc: 'kazandi' });
                // Kendi arayüzünü de durdurabiliriz burada.
            }
        }

        // ── Anahtar Toplama ve Süre Bitimi ──────────────────────
        this.durum.anahtarlar.forEach((a, i) => {
            const dist = Math.hypot(kx - a.x, ky - a.y);
            if (dist < 26) {
                // Toplandı!
                this.durum.toplananAnahtar++;
                this.gonder({ type: 'anahtar_alindi', id: a.id });
                silAnahtar.push(i);
            } else if (now > a.sureBitis) {
                // Süresi doldu
                silAnahtar.push(i);
            }
        });

        // ── Anahtar Silme İşlemleri ──────────────────────────────
        silAnahtar.reverse().forEach(i => {
            const a = this.durum.anahtarlar[i];
            this.durum.anahtarlar.splice(i, 1);
            const sp = this.anahtarSpritelar[a.id];
            if (sp) {
                this.tweens.add({
                    targets: sp, alpha: 0, scale: 0,
                    duration: 300, ease: 'Power2',
                    onComplete: () => sp.destroy()
                });
                delete this.anahtarSpritelar[a.id];
            }
        });

        // ── Düşmanlar ───────────────────────────────────────────
        this.durum.dusmanlar.forEach((d, i) => {
            const obj = this.dusmanlar[d.id];
            const efekt = this.dusmanEfektler[d.id];
            if (!obj || !efekt) return;

            // ── Tuzak hasarları ───────────────────────────────────
            for (const t of this.durum.tuzaklar) {
                const dist = Math.hypot(t.x - d.x, t.y - d.y);
                if (dist > HASAR_MESAFE) continue;

                if (t.tip === 'fire' && t.aktif && now >= efekt.fireDmgAt) {
                    d.can -= ATESH_HASAR;
                    efekt.fireDmgAt = now + ATESH_ARALIK;
                }
                if (t.tip === 'ice' && t.aktif && now >= efekt.fireDmgAt) {
                    d.can -= BUZ_HASAR;
                    efekt.fireDmgAt = now + BUZ_ARALIK;
                    efekt.slowUntil = now + BUZ_YAVAS_SURE;
                }
                if (t.tip === 'light' && t.aktif) {
                    d.can -= 0.4; // sürekli hafif hasar
                }
            }

            // ── Kahramana hasar ───────────────────────────────────
            const distKahraman = Math.hypot(kx - d.x, ky - d.y);
            if (distKahraman < 18) {
                this.durum.kahraman.can = Math.max(0, this.durum.kahraman.can - 0.4);
            }

            // ── Hareket ──────────────────────────────────────────
            const hiz = now < efekt.slowUntil ? DUSMAN_HIZ * BUZ_YAVAS_KATSAYI : DUSMAN_HIZ;
            const dx = kx - d.x, dy = ky - d.y;
            this._hareketEt(d, dx, dy, hiz, dt);

            // ── Sprite + can barı güncelle ────────────────────────
            obj.sprite.setPosition(d.x, d.y);
            obj.sprite.setFlipX(dx < 0);
            // Buz rengi efekti
            if (now < efekt.slowUntil) {
                obj.sprite.setTint(0x88ddff);
            } else {
                obj.sprite.clearTint();
            }
            drawHealthBar(obj.healthBar, d.x, d.y, d.can);

            if (d.can <= 0) silinecekler.push(i);
        });

        // ── Ölü düşmanlar ────────────────────────────────────────
        silinecekler.reverse().forEach(i => {
            const d = this.durum.dusmanlar[i];
            if (!d) return;
            const obj = this.dusmanlar[d.id];
            if (obj) {
                obj.healthBar.setVisible(false);
                this.tweens.add({
                    targets: obj.sprite,
                    alpha: 0, scaleX: 0, scaleY: 0,
                    duration: 220, ease: 'Power2',
                    onComplete: () => { obj.sprite.destroy(); obj.healthBar.destroy(); },
                });
            }
            delete this.dusmanlar[d.id];
            delete this.dusmanEfektler[d.id];
            this.durum.dusmanlar.splice(i, 1);
            this.durum.puan += 10;
            this.durum.kahraman.enerji = Math.min(this.durum.kahraman.enerji + 1, 20);
            hudEnerjiGuncelle(this.durum.kahraman.enerji);
            hudPuanGuncelle(this.durum.puan);
        });
        // ── Süresi dolan tuzaklar ─────────────────────────────────
        this.durum.tuzaklar.forEach((t, i) => {
            if (t.sureBitis !== undefined && now >= t.sureBitis) silTuzak.push(i);
        });
        silTuzak.reverse().forEach(i => {
            const t = this.durum.tuzaklar[i];
            if (!t) return;
            this.durum.tuzaklar.splice(i, 1);
            const ts = this.tuzakSpritelar[t.id];
            if (ts) {
                ts.glow.destroy();
                this.tweens.add({
                    targets: ts.sprite, alpha: 0, scaleX: 0, scaleY: 0,
                    duration: 400, ease: 'Power2',
                    onComplete: () => ts.sprite.destroy(),
                });
                delete this.tuzakSpritelar[t.id];
            }
        });
    }
}
