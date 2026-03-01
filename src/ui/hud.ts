/** HUD (Heads-Up Display) güncelleyiciler */

export function hudCanGuncelle(can: number): void {
    const el = document.getElementById('hudCan');
    const bar = document.getElementById('barCan');
    if (el) el.textContent = String(Math.floor(can));
    if (bar) bar.style.width = `${Math.min(100, can)}%`;
}

export function hudEnerjiGuncelle(enerji: number): void {
    const el = document.getElementById('hudEnerji');
    const bar = document.getElementById('barEnerji');
    if (el) el.textContent = String(enerji);
    if (bar) bar.style.width = `${Math.min(100, (enerji / 20) * 100)}%`;
}

export function hudPuanGuncelle(puan: number): void {
    const el = document.getElementById('hudPuan');
    if (el) el.textContent = String(puan);
}

export function hudPingGuncelle(ms: number): void {
    const el = document.getElementById('hudPing');
    if (el) el.textContent = `${ms}ms`;
}

export function hudAnahtarGuncelle(sayi: number, max: number = 3): void {
    const el = document.getElementById('hudAnahtar');
    if (el) el.textContent = `🔑 ${sayi}/${max}`;
}

export function hudOyunBitti(kazandi: boolean): void {
    const overlay = document.getElementById('oyunBittiOverlay');
    const mesaj = document.getElementById('oyunBittiMesaj');
    if (overlay && mesaj) {
        overlay.style.display = 'flex';
        mesaj.textContent = kazandi ? 'TEBRİKLER, DÜNYAYI KURTARDINIZ! 🎉' : 'OYUN BİTTİ!';
        mesaj.style.color = kazandi ? '#4caf50' : '#f44336';
    }
}
