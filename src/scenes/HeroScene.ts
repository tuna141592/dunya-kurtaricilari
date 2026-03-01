import Phaser from 'phaser';
import {
    HARITA_G, HARITA_Y, TILE, KAHRAMAN_HIZ, TUZAK_RENK,
} from '../constants';
import { T_SU, T_KAYA, HARITA_GRID } from '../map';
import { textureUret, zeminCiz } from '../textures';
import { hudCanGuncelle, hudAnahtarGuncelle } from '../ui/hud';
import { drawHealthBar } from '../ui/healthbar';
import type { OyunDurumu, Dusman, Tuzak, P2PMesaj, Anahtar } from '../types';

type GonderFn = (v: P2PMesaj) => void;

interface DusmanRender {
    sprite: Phaser.GameObjects.Image;
    healthBar: Phaser.GameObjects.Graphics;
}

const JOY_R = 55;  // Dış yarıçap
const JOY_r = 22;  // Thumb yarıçapı
const JOY_DEAD = 0.12; // Ölü bölge

export class KahramanScene extends Phaser.Scene {
    private kahraman!: Phaser.Physics.Arcade.Image;
    private engelGrubu!: Phaser.Physics.Arcade.StaticGroup;
    private dusmanSpritelar: Record<string, DusmanRender> = {};
    private tuzakSpritelar: Record<string, { img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Graphics }> = {};
    private anahtarSpritelar: Record<string, Phaser.GameObjects.Image> = {};
    private kapiSprite: Phaser.GameObjects.Image | null = null;

    // Joystick (Phaser-native)
    private joyBase!: Phaser.GameObjects.Graphics;
    private joyThumb!: Phaser.GameObjects.Graphics;
    private joyCx = 90;
    private joyCy = 0;
    private joyVec = { x: 0, y: 0 };
    private joyPtrId: number | null = null;

    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private wasd!: Record<string, Phaser.Input.Keyboard.Key>;

    private sonX = 0;
    private sonY = 0;

    constructor(
        private readonly gonder: GonderFn,
        private readonly durum: OyunDurumu,
    ) {
        super({ key: 'KahramanScene' });
    }

    create(): void {
        textureUret(this);
        this.physics.world.setBounds(0, 0, HARITA_G, HARITA_Y);
        zeminCiz(this);

        // Kahraman sprite + fizik
        this.kahraman = this.physics.add.image(
            this.durum.kahraman.x, this.durum.kahraman.y, 'kahraman',
        ).setCollideWorldBounds(true);
        this.kahraman.body!.setSize(20, 20);

        // Engel colliderları (su + kaya)
        this._engelEkle();

        // Kamera takip
        this.cameras.main.startFollow(this.kahraman, true, 0.08, 0.08);
        this.cameras.main.setBounds(0, 0, HARITA_G, HARITA_Y);
        this.cameras.main.setZoom(2.2);

        // Klavye
        this.cursors = this.input.keyboard!.createCursorKeys();
        this.wasd = this.input.keyboard!.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
        }) as Record<string, Phaser.Input.Keyboard.Key>;

        this.sonX = this.durum.kahraman.x;
        this.sonY = this.durum.kahraman.y;

        // Phaser-native joystick
        this._joystickOlustur();
    }

    // ── Joystick ────────────────────────────────────────────────

    private _joystickOlustur(): void {
        const W = this.scale.width;
        const H = this.scale.height;
        this.joyCx = 90;
        this.joyCy = H - 90;

        // Çoklu dokunma desteği aktif et
        this.input.addPointer(2);

        // Dış çember (ekrana sabit)
        this.joyBase = this.add.graphics();
        this.joyBase.fillStyle(0xffffff, 0.08);
        this.joyBase.fillCircle(this.joyCx, this.joyCy, JOY_R);
        this.joyBase.lineStyle(2, 0xff8c6a, 0.55);
        this.joyBase.strokeCircle(this.joyCx, this.joyCy, JOY_R);
        this.joyBase.setScrollFactor(0).setDepth(200);

        // Thumb
        this.joyThumb = this.add.graphics();
        this._thumbCiz(this.joyCx, this.joyCy);
        this.joyThumb.setScrollFactor(0).setDepth(201);

        // Pointer olayları
        this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            if (this.joyPtrId !== null) return; // Zaten bir parmak var
            // Sol alt çeyrek: genişçe bir alanı joystick bölgesi kabul et
            if (ptr.x < W * 0.48 && ptr.y > H * 0.5) {
                this.joyPtrId = ptr.id;
                this._joyGuncelle(ptr.x, ptr.y);
            }
        });

        this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
            if (ptr.id === this.joyPtrId) this._joyGuncelle(ptr.x, ptr.y);
        });

        const birak = (ptr: Phaser.Input.Pointer) => {
            if (ptr.id !== this.joyPtrId) return;
            this.joyPtrId = null;
            this.joyVec.x = 0;
            this.joyVec.y = 0;
            this._thumbCiz(this.joyCx, this.joyCy);
        };
        this.input.on('pointerup', birak);
        this.input.on('pointerout', birak);
    }

    private _thumbCiz(px: number, py: number): void {
        this.joyThumb.clear();
        this.joyThumb.fillStyle(0xff8c6a, 0.9);
        this.joyThumb.fillCircle(px, py, JOY_r);
        this.joyThumb.fillStyle(0xffffff, 0.28);
        this.joyThumb.fillCircle(px - JOY_r * 0.25, py - JOY_r * 0.25, JOY_r * 0.4);
    }

    private _joyGuncelle(px: number, py: number): void {
        const dx = px - this.joyCx;
        const dy = py - this.joyCy;
        const dist = Math.hypot(dx, dy);
        const clamp = Math.min(dist, JOY_R);
        const angle = Math.atan2(dy, dx);
        const ox = Math.cos(angle) * clamp;
        const oy = Math.sin(angle) * clamp;
        this.joyVec.x = ox / JOY_R;
        this.joyVec.y = oy / JOY_R;
        this._thumbCiz(this.joyCx + ox, this.joyCy + oy);
    }

    // ── Fizik engelleri ─────────────────────────────────────────

    private _engelEkle(): void {
        this.engelGrubu = this.physics.add.staticGroup();
        HARITA_GRID.forEach((row, r) => {
            row.forEach((tip, c) => {
                if (tip === T_SU || tip === T_KAYA) {
                    const rect = this.add.rectangle(
                        c * TILE + TILE / 2, r * TILE + TILE / 2, TILE, TILE,
                    );
                    rect.setAlpha(0);
                    this.physics.add.existing(rect, true);
                    this.engelGrubu.add(rect);
                }
            });
        });
        this.physics.add.collider(this.kahraman, this.engelGrubu);
    }

    // ── Dış senkronizasyon ──────────────────────────────────────

    disSyncAl(durum: OyunDurumu): void {
        durum.dusmanlar.forEach((d: Dusman) => {
            const render = this.dusmanSpritelar[d.id];
            if (!render) {
                const sprite = this.add.image(d.x, d.y, 'dusman').setScale(0.85).setDepth(10);
                const healthBar = this.add.graphics().setDepth(11);
                this.dusmanSpritelar[d.id] = { sprite, healthBar };
                drawHealthBar(healthBar, d.x, d.y, d.can);
            } else {
                render.sprite.setFlipX(d.x < this.kahraman.x);
                render.sprite.setPosition(d.x, d.y);
                drawHealthBar(render.healthBar, d.x, d.y, d.can);
            }
        });
        const aktif = new Set(durum.dusmanlar.map((d: Dusman) => d.id));
        for (const id of Object.keys(this.dusmanSpritelar)) {
            if (!aktif.has(id)) {
                const r = this.dusmanSpritelar[id];
                r.healthBar.setVisible(false);
                this.tweens.add({
                    targets: r.sprite,
                    alpha: 0, scaleX: 0, scaleY: 0, duration: 150,
                    onComplete: () => { r.sprite.destroy(); r.healthBar.destroy(); },
                });
                delete this.dusmanSpritelar[id];
            }
        }
        this._tuzaklariSync(durum.tuzaklar);
        this._anahtarlariSync(durum.anahtarlar);

        if (durum.kapi && !this.kapiSprite) {
            this.kapiSprite = this.add.image(durum.kapi.x, durum.kapi.y, 'kapi').setDepth(4);
        }

        hudCanGuncelle(durum.kahraman.can);
        hudAnahtarGuncelle(durum.toplananAnahtar, 3);
    }

    tuzakEkle(tuzak: Tuzak): void {
        if (this.tuzakSpritelar[tuzak.id]) return;
        const img = this.add.image(tuzak.x, tuzak.y, `tuzak_${tuzak.tip}`).setDepth(5);
        const glow = this.add.graphics().setDepth(4);
        glow.fillStyle(TUZAK_RENK[tuzak.tip], 0.12);
        glow.fillCircle(tuzak.x, tuzak.y, 24);
        this.tuzakSpritelar[tuzak.id] = { img, glow };
    }

    /** State sync sırasında silinmiş tuzakları kaldır */
    private _tuzaklariSync(aktifTuzaklar: Tuzak[]): void {
        const aktifIds = new Set(aktifTuzaklar.map(t => t.id));
        for (const id of Object.keys(this.tuzakSpritelar)) {
            if (!aktifIds.has(id)) {
                const ts = this.tuzakSpritelar[id];
                ts.glow.destroy();
                this.tweens.add({
                    targets: ts.img, alpha: 0, scaleX: 0, scaleY: 0,
                    duration: 400, ease: 'Power2',
                    onComplete: () => ts.img.destroy(),
                });
                delete this.tuzakSpritelar[id];
            }
        }
    }

    /** State sync sırasında silinmiş veya eklenmiş anahtarları senkronize et */
    private _anahtarlariSync(aktifAnahtarlar: Anahtar[]): void {
        const aktifIds = new Set(aktifAnahtarlar.map(a => a.id));

        // Yeni eklenenler
        aktifAnahtarlar.forEach(a => {
            if (!this.anahtarSpritelar[a.id]) {
                const sprite = this.add.image(a.x, a.y, 'anahtar').setDepth(6);
                this.tweens.add({
                    targets: sprite, y: a.y - 6,
                    yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut'
                });
                this.anahtarSpritelar[a.id] = sprite;
            }
        });

        // Silinmesi gerekenler
        for (const id of Object.keys(this.anahtarSpritelar)) {
            if (!aktifIds.has(id)) {
                const sp = this.anahtarSpritelar[id];
                this.tweens.add({
                    targets: sp, alpha: 0, scale: 0,
                    duration: 300, ease: 'Power2',
                    onComplete: () => sp.destroy()
                });
                delete this.anahtarSpritelar[id];
            }
        }
    }

    // ── Update ──────────────────────────────────────────────────

    update(): void {
        const body = this.kahraman.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0, 0);

        // Klavye
        const sol = this.cursors.left.isDown || this.wasd['left'].isDown;
        const sag = this.cursors.right.isDown || this.wasd['right'].isDown;
        const yuk = this.cursors.up.isDown || this.wasd['up'].isDown;
        const asag = this.cursors.down.isDown || this.wasd['down'].isDown;

        if (sol) body.setVelocityX(-KAHRAMAN_HIZ);
        if (sag) body.setVelocityX(KAHRAMAN_HIZ);
        if (yuk) body.setVelocityY(-KAHRAMAN_HIZ);
        if (asag) body.setVelocityY(KAHRAMAN_HIZ);
        if ((sol || sag) && (yuk || asag)) body.velocity.scale(0.707);
        if (sol) this.kahraman.setFlipX(true);
        if (sag) this.kahraman.setFlipX(false);

        // Joystick (Phaser pointer — öncelikli, sıfır değilse override)
        if (Math.abs(this.joyVec.x) > JOY_DEAD || Math.abs(this.joyVec.y) > JOY_DEAD) {
            body.setVelocityX(this.joyVec.x * KAHRAMAN_HIZ);
            body.setVelocityY(this.joyVec.y * KAHRAMAN_HIZ);
            if (this.joyVec.x < -JOY_DEAD) this.kahraman.setFlipX(true);
            if (this.joyVec.x > JOY_DEAD) this.kahraman.setFlipX(false);
        }

        // Pozisyon değişince gönder
        const nx = this.kahraman.x, ny = this.kahraman.y;
        if (Math.abs(nx - this.sonX) + Math.abs(ny - this.sonY) > 4) {
            this.sonX = nx; this.sonY = ny;
            this.durum.kahraman.x = nx; this.durum.kahraman.y = ny;
            this.gonder({ type: 'hero_hareket', x: nx, y: ny });
        }
    }
}
