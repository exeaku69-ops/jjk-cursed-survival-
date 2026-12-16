const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.use(express.static(path.join(__dirname, 'public')));

const players = {};
const MAX_PLAYERS = 2;
const boss = { name: 'Sukuna (King of Curses)', hp: 5000, maxHp: 5000, x: 0, z: -30, alive: true };

app.get('/health', (_req, res) => res.json({ ok: true, players: Object.keys(players).length }));

io.on('connection', socket => {
  if (Object.keys(players).length >= MAX_PLAYERS) {
    socket.emit('full');
    socket.disconnect(true);
    return;
  }

  players[socket.id] = {
    id: socket.id, x: 0, y: 1, z: 10, rot: 0, hp: 100, maxHp: 100,
    character: 'yuji', ce: 100, alive: true
  };

  socket.emit('init', { id: socket.id, players, boss });
  socket.broadcast.emit('playerJoined', players[socket.id]);

  socket.on('selectCharacter', char => {
    const allowed = ['yuji','megumi','nobara','gojo','todo','yuta'];
    if (!players[socket.id] || !allowed.includes(char)) return;
    players[socket.id].character = char;
    io.emit('playerUpdated', players[socket.id]);
  });

  socket.on('move', data => {
    const p = players[socket.id];
    if (!p || !p.alive || !data) return;
    p.x = Math.max(-90, Math.min(90, Number(data.x) || 0));
    p.z = Math.max(-90, Math.min(90, Number(data.z) || 0));
    p.y = Math.max(1, Math.min(4, Number(data.y) || 1));
    p.rot = Number(data.rot) || 0;
    socket.broadcast.emit('playerMoved', p);
  });

  socket.on('attackBoss', amount => {
    if (!players[socket.id] || !players[socket.id].alive || !boss.alive) return;
    const dmg = Math.max(0, Math.min(300, Number(amount) || 0));
    boss.hp = Math.max(0, boss.hp - dmg);
    if (boss.hp === 0) boss.alive = false;
    io.emit('bossUpdate', boss);
    if (!boss.alive) io.emit('bossDefeated');
  });

  socket.on('bossAttack', data => {
    if (!players[socket.id] || !data) return;
    const bx = Number(data.x) || 0, bz = Number(data.z) || 0;
    Object.values(players).forEach(player => {
      if (player.alive && Math.hypot(player.x - bx, player.z - bz) < 5) {
        player.hp = Math.max(0, player.hp - 15);
        if (player.hp === 0) player.alive = false;
        io.to(player.id).emit('playerDamaged', { hp: player.hp, alive: player.alive });
      }
    });
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log(`JJK server listening on ${port}`));
