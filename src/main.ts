import Phaser from 'phaser';
import { BaglantiYoneticisi } from './network';
import { KoruyucuScene } from './scenes/GuardianScene';
import { KahramanScene } from './scenes/HeroScene';
import { hudCanGuncelle, hudEnerjiGuncelle, hudPuanGuncelle, hudPingGuncelle, hudOyunBitti } from './ui/hud';
import type { OyunDurumu, TuzakTipi, Rol } from './types';
import { TUZAK_MALIYET } from './constants';

// ── Global oyun durumu ─────────────────────────────────────────
let durum_oyun: OyunDurumu = {
    kahraman: { x: 400, y: 400, can: 100, enerji: 6 },
    dusmanlar: [],
    tuzaklar: [],
    anahtarlar: [],
    toplananAnahtar: 0,
    kapi: null,
    puan: 0,
    tick: 0,
    oyunAktif: true,
};
let seciliTuzak: TuzakTipi = 'fire';
let rol: Rol | null = null;
let phaserOyun: Phaser.Game | null = null;
const baglan = new BaglantiYoneticisi();

// ── Rol seçimi ─────────────────────────────────────────────────
const urlRol = new URLSearchParams(window.location.search).get('role') as Rol | null;
if (urlRol === 'guardian' || urlRol === 'hero') {
    selectRole(urlRol);
} else {
    document.getElementById('roleSelect')!.classList.add('show');
}

(window as unknown as Record<string, unknown>)['selectRole'] = selectRole;
(window as unknown as Record<string, unknown>)['connectToGuardian'] = connectToGuardian;
(window as unknown as Record<string, unknown>)['selectTrap'] = selectTrap;

function selectRole(r: Rol): void {
    rol = r;
    history.replaceState(null, '', `?role=${r}`);
    document.getElementById('roleSelect')!.style.display = 'none';
    document.getElementById('gameScreen')!.style.display = 'block';
    document.getElementById('mainCard')!.classList.add(r);

    if (r === 'guardian') {
        document.getElementById('roleBadge')!.textContent = '🛡️ KORUYUCU';
        document.getElementById('screenTitle')!.textContent = 'Oda Hazır';
        document.getElementById('screenSubtitle')!.textContent = 'Arkadaşın bağlanmayı bekliyor…';
        document.getElementById('guardianPanel')!.style.display = 'block';
        lobbyGuardian();
    } else {
        document.getElementById('roleBadge')!.textContent = '🏃 KAHRAMAN';
        document.getElementById('screenTitle')!.textContent = 'Odaya Gir';
        document.getElementById('screenSubtitle')!.textContent = 'Koruyucunun verdiği kodu gir';
        document.getElementById('heroPanel')!.style.display = 'block';
        lobbyHero();
    }
}

// ── PeerJS Lobby ───────────────────────────────────────────────
async function lobbyGuardian(): Promise<void> {
    const oda = Math.random().toString(36).substring(2, 6).toUpperCase();
    try {
        // 1) Peer sunucusunu başlat — yalnızca peer hazır olunca resolve
        await baglan.guardianIlkle(oda);
        document.getElementById('myRoomId')!.textContent = oda;
        gosterDurum('waiting', `⏳ "${oda}" odasında bekliyorum…`);

        // 2) Hero gerçekten bağlanana kadar bekle
        baglan.onConnection(() => {
            baglan.onMesaj((v) => {
                if (v.type === 'hero_hareket') {
                    durum_oyun.kahraman.x = v.x;
                    durum_oyun.kahraman.y = v.y;
                    (phaserOyun?.scene.getScene('KoruyucuScene') as KoruyucuScene | null)
                        ?.kahramanGuncelle(v.x, v.y);
                }
            });
            baglan.startPingLoop(hudPingGuncelle);
            baglan.onKapat = () => { document.getElementById('hudPing')!.textContent = '❌'; };
            gosterDurum('success', '✅ Arkadaş bağlandı! Oyun başlıyor…');
            setTimeout(oyunuBaslat, 1200);
        });
    } catch (e: unknown) {
        gosterDurum('error', `❌ ${(e as Error).message}`);
    }
}


async function lobbyHero(): Promise<void> {
    try {
        await baglan.heroIlkle();
        gosterDurum('waiting', '⏳ Hazır. Oda kodunu gir.');
        (document.getElementById('connectBtn') as HTMLButtonElement).disabled = false;
    } catch (e: unknown) {
        gosterDurum('error', `❌ ${(e as Error).message}`);
    }
}

async function connectToGuardian(): Promise<void> {
    const input = document.getElementById('roomInput') as HTMLInputElement;
    const kod = input.value.trim().toUpperCase();
    if (kod.length !== 4) { gosterDurum('error', '⚠️ 4 haneli kodu eksiksiz gir!'); return; }
    gosterDurum('waiting', `🔗 "${kod}" odasına bağlanıyorum…`);
    (document.getElementById('connectBtn') as HTMLButtonElement).disabled = true;
    try {
        await baglan.heroConnect(kod);
        baglan.onMesaj((v) => {
            if (v.type === 'state') {
                durum_oyun = v.payload;
                (phaserOyun?.scene.getScene('KahramanScene') as KahramanScene | null)
                    ?.disSyncAl(v.payload);
                hudCanGuncelle(v.payload.kahraman.can);
            }
            if (v.type === 'tuzak_koy') {
                (phaserOyun?.scene.getScene('KahramanScene') as KahramanScene | null)
                    ?.tuzakEkle(v.tuzak);
            }
            if (v.type === 'level_bitti') {
                hudOyunBitti(v.sonuc === 'kazandi');
            }
        });
        baglan.startPingLoop(hudPingGuncelle);
        gosterDurum('success', '✅ Bağlandım! Oyun başlıyor…');
        setTimeout(oyunuBaslat, 1200);
    } catch (e: unknown) {
        gosterDurum('error', `❌ ${(e as Error).message}`);
        (document.getElementById('connectBtn') as HTMLButtonElement).disabled = false;
    }
}

// ── Oyun başlat ───────────────────────────────────────────────
function oyunuBaslat(): void {
    document.getElementById('lobby')!.style.display = 'none';
    document.getElementById('game-container')!.style.display = 'block';
    document.getElementById('hud')!.classList.add('show');

    if (rol === 'guardian') {
        document.getElementById('trap-bar')!.classList.add('show');
        document.getElementById('hudBadge')!.textContent = '🛡️ KORUYUCU';
        document.getElementById('hudBadge')!.className = 'hud-badge hud-guardian';
        document.getElementById('hudMid')!.innerHTML = `
      <div class="bar-wrap">
        <span class="bar-label">⚡ ENERJİ</span>
        <div class="bar-bg bar-enerji"><div class="bar-fill" id="barEnerji" style="width:30%"></div></div>
        <span class="bar-val" id="hudEnerji">6</span>
      </div>
      <div class="bar-wrap" style="margin-left:16px">
        <span class="bar-label">🏆 PUAN</span>
        <span class="bar-val" id="hudPuan" style="color:#6aff8c">0</span>
      </div>`;

        const scene = new KoruyucuScene(
            (v) => baglan.gonder(v),
            durum_oyun,
            () => seciliTuzak,
        );
        phaserOyun = new Phaser.Game({
            type: Phaser.AUTO,
            parent: 'game-container',
            width: window.innerWidth,
            height: window.innerHeight,
            backgroundColor: '#0a0a1a',
            physics: { default: 'arcade', arcade: { debug: false } },
            scene: [scene],
        });
    } else {
        document.getElementById('hudBadge')!.textContent = '🏃 KAHRAMAN';
        document.getElementById('hudBadge')!.className = 'hud-badge hud-hero';
        document.getElementById('hudMid')!.innerHTML = `
      <div class="bar-wrap">
        <span class="bar-label">❤️ CAN</span>
        <div class="bar-bg bar-can"><div class="bar-fill" id="barCan" style="width:100%"></div></div>
        <span class="bar-val" id="hudCan" style="color:#ff8888">100</span>
      </div>`;

        const scene = new KahramanScene(
            (v) => baglan.gonder(v),
            durum_oyun,
        );
        phaserOyun = new Phaser.Game({
            type: Phaser.AUTO,
            parent: 'game-container',
            width: window.innerWidth,
            height: window.innerHeight,
            backgroundColor: '#0a0a1a',
            physics: { default: 'arcade', arcade: { debug: false } },
            scene: [scene],
        });
    }
}

// ── Yardımcılar ───────────────────────────────────────────────
function selectTrap(tip: TuzakTipi): void {
    seciliTuzak = tip;
    document.querySelectorAll('.trap-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`trap-${tip}`)?.classList.add('active');
}

function gosterDurum(tip: string, msg: string): void {
    const el = document.getElementById('statusBox')!;
    el.className = `status show ${tip}`;
    el.textContent = msg;
}
