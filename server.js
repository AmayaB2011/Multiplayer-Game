import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
app.use(express.static("public"));
const rooms = {};

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code;
  do {
    code = "";
    for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  } while (rooms[code]);
  return code;
}

function sendRoom(code) {
  const room = rooms[code];
  io.to(code).emit("room", {
    code,
    players: room.players.map(p => p.name),
    hostId: room.players[0].id,
  });
}

io.on("connection", socket => {
  socket.on("create", (name, reply) => {
    const code = makeCode();
    rooms[code] = { started: false, players: [{ id: socket.id, name }] };
    socket.data.code = code;
    socket.join(code);
    reply({ ok: true });
    sendRoom(code);
  });

  socket.on("join", ({ code, name }, reply) => {
    code = String(code).toUpperCase();
    const room = rooms[code];
    if (!room) return reply({ error: "ROOM NOT FOUND" });
    if (room.started) return reply({ error: "THAT GAME HAS ALREADY STARTED" });
    if (room.players.some(p => p.name === name)) return reply({ error: "THAT NAME IS TAKEN" });

    room.players.push({ id: socket.id, name });
    socket.data.code = code;
    socket.join(code);
    reply({ ok: true });
    sendRoom(code);
  });

  socket.on("start", () => {
    const code = socket.data.code;
    const room = rooms[code];
    if (!room || room.players[0].id !== socket.id) return;

    room.started = true;
    io.to(code).emit("gameStarted");   // every player's browser opens game.html
  });
  socket.on("enterGame", (data, reply) => {
    const { code, name } = data || {};
    const room = rooms[code];
    const player = room?.players.find(p => p.name === name);
    if (!player) return reply({ error: "YOU ARE NOT IN THIS GAME" });

    player.id = socket.id;
    socket.data.code = code;
    socket.join(code);
    reply({ players: room.players.map(p => p.name) });
  });

  socket.on("disconnect", () => {
    const code = socket.data.code;
    const room = rooms[code];
    if (!room) return;
    if (room.started) return;

    room.players = room.players.filter(p => p.id !== socket.id);
    if (room.players.length === 0) delete rooms[code];
    else sendRoom(code);
  });

  socket.on("sayHi", () => {
    const room = rooms[socket.data.code];
    const player = room?.players.find(p => p.id === socket.id);
    if (player) io.to(socket.data.code).emit("someoneSaidHi", player.name);
  });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => console.log(`Running on http://localhost:${PORT}`));