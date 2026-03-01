const express = require("express");
const { PeerServer } = require("peer");
const path = require("path");

const app = express();
const PORT = 3000;
const PEER_PORT = 9000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "game.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  🌍 Dünya Kurtarıcılar — Sunucu Hazır");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`  Oyun:   http://localhost:${PORT}`);
  console.log(`  Sinyal: ws://localhost:${PEER_PORT}`);
  console.log("");
  console.log("  12 yaş → http://localhost:3000/game.html?role=guardian");
  console.log("   8 yaş → http://localhost:3000/game.html?role=hero");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
});

const peerServer = PeerServer({ port: PEER_PORT, path: "/", host: "0.0.0.0" });

peerServer.on("connection", (client) => {
  console.log(`✅ Bağlandı: ${client.getId()}`);
});

peerServer.on("disconnect", (client) => {
  console.log(`❌ Ayrıldı: ${client.getId()}`);
});
