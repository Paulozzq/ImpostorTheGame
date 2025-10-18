const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const rooms = {}; // { roomName: { players: [], host: "nombre", started: false } }

// 🔹 Cuando un usuario se conecta
io.on("connection", (socket) => {
  console.log("🟢 Usuario conectado:", socket.id);

  // ✅ Unirse o crear sala
  socket.on("join_room", ({ room, name }) => {
    if (!rooms[room]) {
      rooms[room] = { players: [], host: name, started: false };
    }

    if (!rooms[room].players.includes(name)) {
      rooms[room].players.push(name);
    }

    socket.join(room);
    socket.data = { room, name };

    console.log(`👥 ${name} se unió a la sala "${room}"`);
    io.to(room).emit("players_update", rooms[room]);
  });

  // ✅ Iniciar partida (solo host)
  socket.on("start_game", ({ room }) => {
    const roomData = rooms[room];
    if (!roomData || roomData.players.length < 2) return;

    if (roomData.started) return;
    roomData.started = true;

    const players = [...roomData.players];
    const randomWord = getRandomPlayerName();
    const impostorIndex = Math.floor(Math.random() * players.length);

    players.forEach((player, index) => {
      const isImpostor = index === impostorIndex;
      const role = isImpostor ? "IMPOSTOR" : "JUGADOR";
      const word = isImpostor ? null : randomWord;

      io.to(room).emit("assign_role", {
        player,
        role,
        word,
      });
    });

    console.log(`🎮 Partida iniciada en sala "${room}"`);
  });

  // 🔴 Desconexión del jugador
  socket.on("disconnect", () => {
    const { room, name } = socket.data || {};
    if (!room || !rooms[room]) return;

    console.log(`❌ ${name} salió de la sala ${room}`);
    const roomData = rooms[room];

    roomData.players = roomData.players.filter((p) => p !== name);

    if (roomData.players.length === 0) {
      delete rooms[room];
      console.log(`💣 Sala "${room}" eliminada (vacía)`);
    } else {
      if (roomData.host === name) {
        roomData.host = roomData.players[0];
        console.log(`👑 Nuevo host: ${roomData.host}`);
      }
      io.to(room).emit("players_update", roomData);
    }
  });
});

// 🎯 Lista de jugadores de fútbol
const playerNames = [
  "Messi", "Cristiano Ronaldo", "Neymar", "Mbappé", "Lewandowski",
  "Haaland", "Modric", "Salah", "Benzema", "Vinicius Jr", "Rodri", "Pedri",
  "Griezmann", "De Bruyne", "Son Heung-min", "Dybala", "Kane", "Valverde",
  "Foden", "Garnacho", "Bellingham", "Courtois", "Gavi", "Rashford",
  "Casemiro", "Álvarez", "Di María", "Piqué", "Ramos", "Alisson",
  "Van Dijk", "Kroos", "Busquets", "Enzo Fernández", "Müller", "Sané",
  "João Félix", "Chiesa", "Kvaratskhelia", "Odegaard", "Camavinga",
  "Theo Hernández", "Hakimi", "Lautaro", "Bernardo Silva", "Bruno Fernandes",
  "Gündogan", "Oblak", "Rúben Dias", "David Silva", "Reus", "Mahrez",
  "Varane", "De Gea", "Cancelo", "Mendy"
];

function getRandomPlayerName() {
  return playerNames[Math.floor(Math.random() * playerNames.length)];
}

server.listen(3000, () => {
  console.log("🚀 Servidor corriendo en puerto 3000");
});
