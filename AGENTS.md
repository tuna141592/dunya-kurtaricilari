# 🌍 Dünya Kurtarıcılar — AGENTS.md

Bu dosya AI coding assistant'ların (Claude Code, Cursor, Copilot vb.)
projeyi hızlıca anlaması için yazılmıştır.

---

## Proje Özeti

İki kardeşin aynı ağda farklı cihazlardan oynadığı **asimetrik co-op** oyunu.
- **Koruyucu (Arkadaş 1):** Haritayı yukarıdan görür, tuzak kurar, strateji yapar
- **Kahraman (Arkadaş 2):** Sahada koşar, canavarlardan kaçar, enerji toplar

İletişim **WebRTC P2P** üzerinden, sunucu sadece sinyal için kullanılır.

---

## Stack

| Katman | Teknoloji | Neden |
|--------|-----------|-------|
| Oyun motoru | Phaser.js 3 (CDN) | Sprite, fizik, animasyon built-in |
| P2P iletişim | PeerJS 1.5 (CDN) | WebRTC wrapper, kurulumu basit |
| Sinyal sunucusu | PeerJS Server (npm) | Sadece handshake, oyun verisi geçmiyor |
| HTTP sunucusu | Express.js | Statik dosya sunumu |
| Runtime | Node.js | Sunucu tarafı |

---

## Klasör Yapısı

```
dunya-kurtaricilari/
├── server.js              # Express + PeerJS sinyal sunucusu
├── package.json
├── AGENTS.md              # Bu dosya
└── public/
    ├── game.html          # Ana oyun sayfası — lobby + her iki Phaser scene
    └── assets/            # (henüz yok) Sprite, ses dosyaları
```

> Not: Scene'ler şu an `game.html` içinde `class` olarak tanımlı.
> İleride büyüyünce `public/scenes/` klasörüne taşınacak.

---

## Portlar

| Port | Ne için |
|------|---------|
| 3000 | HTTP — oyun sayfası |
| 9000 | WebSocket — PeerJS sinyal |

---

## URL Parametreleri

```
/?role=guardian   → Koruyucu ekranı (Arkadaş 1)
/?role=hero       → Kahraman ekranı (Arkadaş 2)
/                 → Rol seçim ekranı
```

---

## Mevcut Durum (Tamamlanan)

**Altyapı**
- [x] Express + PeerJS sinyal sunucusu ayakta (port 3000 / 9000)
- [x] Rol seçim ekranı (URL param veya tıklama ile)
- [x] 4 haneli oda kodu üretimi (Koruyucu tarafında)
- [x] P2P bağlantı kurulumu (Kahraman → Koruyucu)
- [x] Ping/pong latency ölçümü (her 2 saniyede, HUD'da görünür)

**Oyun — Koruyucu (`KoruyucuScene`)**
- [x] Tüm harita kuşbakışı, zoom haritayı pencereye sığdırır
- [x] Grid zeminli harita (1600×1200, tile=40px), dekoratif ağaçlar
- [x] Haritaya tıklayınca seçili tuzak tile'a yapışarak yerleşir
- [x] Alt bar: 🔥 Ateş / ❄️ Buz / 🧱 Duvar / 💡 Işık seçici
- [x] Her 3.5 saniyede harita kenarından 👾 düşman spawn
- [x] Düşmanlar kahramana doğru hareket eder
- [x] Tuzak çarpışması: hasar tipleri (fire→50, light→40, wall→engel)
- [x] Düşman ölünce: puan +10, enerji +1
- [x] HUD: enerji + puan canlı güncellenir
- [x] Her 80ms'de `state` mesajı kahraman ekranına gönderilir

**Oyun — Kahraman (`KahramanScene`)**
- [x] Yakın çekim (zoom: 2.0), kamera karakteri yumuşakça takip eder
- [x] WASD + ok tuşları ile hareket, diagonal normalize
- [x] Pozisyon değişince `hero_hareket` mesajı koruyucuya gönderilir (eşik: 4px)
- [x] Koruyucunun koyduğu tuzaklar anlık görünür
- [x] Düşmanlar koruyucudan gelen `state` ile senkronize edilir
- [x] HUD: can barı canlı güncellenir

---

## Sıradaki Adımlar

- [ ] Oyun sonu ekranı (can=0 veya süre bitince)
- [ ] Yeni düşman tipleri (hızlı, zırhlı vb.)
- [ ] Düşman sayısı zaman içinde artsın (zorluk skalası)
- [ ] Ses efektleri (tuzak koyma, düşman ölme)
- [ ] Sprite/görsel iyileştirme (emoji → gerçek asset)
- [ ] Yeniden bağlanma desteği (`conn.on("close")`)

---

## P2P Mesaj Protokolü

Tüm mesajlar JSON. `type` alanı zorunlu.

```js
// Altyapı
{ type: "ping", id: Number }
{ type: "pong", id: Number }

// Oyun — Koruyucu → Kahraman
{ type: "state",    payload: OyunDurumu }   // her 80ms
{ type: "tuzak_koy", tuzak: Tuzak }         // anlık

// Oyun — Kahraman → Koruyucu
{ type: "hero_hareket", x: Number, y: Number }  // pozisyon değişince
```

**Kural:** Sunucu üzerinden hiçbir oyun verisi geçmez. Her şey P2P.
**Kural:** Koruyucu `durum_oyun`'u yönetir ve periyodik olarak gönderir. Kahraman sadece kendi hareketini gönderir.

---

## GameState Yapısı (Aktif)

```js
// global: durum_oyun
{
  kahraman: {
    x: Number, y: Number,
    can: Number,     // 0-100, düşman çarpınca azalır
    enerji: Number,  // tuzak koymak için kaynak, düşman öldürünce +1
  },
  dusmanlar: [
    { id: String, x: Number, y: Number, can: Number }
  ],
  tuzaklar: [
    { id: String, x: Number, y: Number, tip: String, aktif: Boolean }
  ],
  puan: Number,
  tick: Number,  // her 80ms +1, senkronizasyon referansı
}
```

**Tuzak tipleri ve hasar değerleri:**

| tip   | emoji | maliyet | hasar | not             |
|-------|-------|---------|-------|-----------------|
| fire  | 🔥    | 1       | 50    | bir kez çalışır |
| ice   | ❄️    | 1       | 0     | yavaşlatır (TODO) |
| wall  | 🧱    | 2       | 0     | engel, tekrar kullanılır |
| light | 💡    | 1       | 40    | bir kez çalışır |

---

## Kodlama Kuralları

- **ES6+ modern JS** — class, arrow fn, async/await
- **Yorum dili: Türkçe** — iki kardeş kodu okuyabilmeli
- Her Phaser scene kendi dosyasında olmalı (`public/scenes/`)
- State değişikliklerini **sadece Koruyucu (guardian) yönetir** → kahraman state'i okur, eylemlerini gönderir
- Magic number yok — sabitleri dosya başında `const` olarak tanımla
- Console.log'lar Türkçe olsun (`console.log("Düşman spawn oldu:", enemy)`)

---

## Sık Kullanılan Komutlar

```bash
# Sunucuyu başlat
node server.js

# Koruyucu ekranı (geliştirme)
open http://localhost:3000/game.html?role=guardian

# Kahraman ekranı (geliştirme)
open http://localhost:3000/game.html?role=hero
```

---

## Önemli Notlar

1. **Ağ gecikmesi** aynı ağda <5ms — gerçek zamanlı senkronizasyon sorun değil
2. **PeerJS CDN** kullanılıyor client tarafında (`peerjs@1.5.4`, `phaser@3.60.0`)
3. Koruyucu her zaman **host** rolünde — oda kodunu o üretir, düşman spawn mantığı onda çalışır
4. **Fizik sadece Kahraman ekranında** — koruyucu ekranında düşman hareketi manuel hesaplanır
5. Düşman `id`'leri `d_${Date.now()}` formatında — çakışma riski düşük ama yüksek frekanslı spawn'da dikkat
6. Tuzak `id`'leri `t_${Date.now()}` — aynı kural geçerli
7. Kahraman bağlantıyı kaybederse `conn.on("close")` tetiklenir — **yeniden bağlanma henüz yok**
8. Phaser canvas `window.innerWidth × window.innerHeight` boyutunda açılır, responsive değil