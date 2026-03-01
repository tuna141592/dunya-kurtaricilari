import Peer, { DataConnection } from 'peerjs';
import type { P2PMesaj, OyunDurumu, Tuzak } from './types';
import { PEER_PORT } from './constants';
import { hudOyunBitti } from './ui/hud';

export type MesajHandler = (mesaj: P2PMesaj) => void;

export class BaglantiYoneticisi {
    private peer: Peer | null = null;
    private conn: DataConnection | null = null;
    private pingStart = 0;
    private pingId = 0;
    private handler: MesajHandler | null = null;

    onPing?: (ms: number) => void;
    onKapat?: () => void;

    private host(): string {
        return window.location.hostname;
    }

    /** Koruyucu: Peer sunucusunu başlat (sadece peer hazır olunca resolve olur) */
    async guardianIlkle(odaKodu: string): Promise<void> {
        return new Promise((resolve, reject) => {
            // Vercel gibi sunucusuz platformlarda server.js çalışmayacağı için
            // public PeerJS cloud sunucusunu kullanıyoruz.
            this.peer = new Peer(odaKodu);
            this.peer.on('open', () => resolve());
            this.peer.on('error', reject);
        });
    }

    /** Koruyucu: Hero bağlantısını bekle — bağlandığında callback çağrılır */
    onConnection(callback: () => void): void {
        if (!this.peer) return;
        this.peer.on('connection', (c) => {
            this.conn = c;
            this._baglantiAyarla();
            callback();
        });
    }

    /** Hero: Peer oluştur */
    async heroIlkle(): Promise<string> {
        return new Promise((resolve, reject) => {
            // Vercel gibi sunucusuz platformlar için public network
            this.peer = new Peer();
            this.peer.on('open', (id) => resolve(id));
            this.peer.on('error', reject);
        });
    }

    /** Hero: Koruyucunun odasına bağlan */
    async heroConnect(odaKodu: string): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.peer) { reject(new Error('Peer başlatılmadı')); return; }
            this.conn = this.peer.connect(odaKodu, { reliable: true });
            this.conn.on('open', () => {
                this._baglantiAyarla();
                resolve();
            });
            this.conn.on('error', reject);
        });
    }

    onMesaj(handler: MesajHandler): void {
        this.handler = handler;
    }

    gonder(mesaj: P2PMesaj): void {
        if (this.conn?.open) this.conn.send(mesaj);
    }

    startPingLoop(onMs: (ms: number) => void): void {
        this.onPing = onMs;
        setInterval(() => {
            if (this.conn?.open) {
                this.pingStart = Date.now();
                this.gonder({ type: 'ping', id: this.pingId++ });
            }
        }, 2000);
    }

    private _baglantiAyarla(): void {
        if (!this.conn) return;
        this.conn.on('data', (raw) => {
            const v = raw as P2PMesaj;
            if (v.type === 'ping') { this.gonder({ type: 'pong', id: v.id }); return; }
            if (v.type === 'pong') { this.onPing?.(Date.now() - this.pingStart); return; }
            this.handler?.(v);
        });
        this.conn.on('close', () => this.onKapat?.());
    }
}
