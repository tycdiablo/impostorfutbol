// =============================================================================
//  IMPOSTOR FÚTBOL PRO — Servidor
//  Express sirve la web (carpeta /public) y Socket.IO maneja las salas online.
//  No necesita base de datos: todas las categorías están en public/data.js
// =============================================================================
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const DATA = require('./public/data.js');

const PORT = process.env.PORT || 3000;
// Orígenes permitidos (separados por coma). Por defecto se acepta cualquiera.
const ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim())
  : true;

const app = express();
app.use(cors({ origin: ORIGINS }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => res.json({ ok: true, rooms: Object.keys(rooms).length }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGINS, methods: ['GET', 'POST'] } });

// -----------------------------------------------------------------------------
//  Constantes
// -----------------------------------------------------------------------------
const MAX_PLAYERS = 16;
const RECONNECT_GRACE_MS = 45000;
const REACTIONS = ['😂', '🤔', '😱', '🔥', '👀', '🤡', '🐐', '⚽', '🟥', '🟨', '👏', '💀'];
const DEFAULT_SETTINGS = {
  mode: 'clasico',
  categories: DATA.CATEGORIES.filter(c => c.group !== 'colegio').map(c => c.id),
  clueTime: 30,
  discussTime: 60,
  voteTime: 30,
  maxRounds: 3,
  clueWords: 2,
  impostorHint: true,
  impostorGuess: true,
  isPublic: false
};

const rooms = {};

// -----------------------------------------------------------------------------
//  Utilidades
// -----------------------------------------------------------------------------
function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (rooms[code]);
  return code;
}

const clamp = (n, min, max, def) => {
  n = Number(n);
  if (!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, Math.round(n)));
};

function cleanText(str, max) {
  return String(str || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function sanitizeSettings(input, prev) {
  const s = Object.assign({}, prev || DEFAULT_SETTINGS);
  if (!input || typeof input !== 'object') return s;
  if (DATA.MODES[input.mode]) s.mode = input.mode;
  if (Array.isArray(input.categories)) {
    const cats = input.categories.filter(id => DATA.BY_ID[id]);
    if (cats.length) s.categories = cats;
  }
  if ('clueTime' in input) s.clueTime = clamp(input.clueTime, 10, 90, 30);
  if ('discussTime' in input) s.discussTime = clamp(input.discussTime, 15, 300, 60);
  if ('voteTime' in input) s.voteTime = clamp(input.voteTime, 10, 90, 30);
  if ('maxRounds' in input) s.maxRounds = clamp(input.maxRounds, 1, 6, 3);
  if ('clueWords' in input) s.clueWords = clamp(input.clueWords, 1, 4, 2);
  if ('impostorHint' in input) s.impostorHint = !!input.impostorHint;
  if ('impostorGuess' in input) s.impostorGuess = !!input.impostorGuess;
  if ('isPublic' in input) s.isPublic = !!input.isPublic;
  return s;
}

const EMOJI_RE = /\p{Extended_Pictographic}/u;
const NON_EMOJI_RE = /[\p{L}\p{N}]/u;

function getPlayer(room, cid) { return room.players.find(p => p.cid === cid); }
function alivePlayers(room) { return room.players.filter(p => p.alive); }

function publicRoomsList() {
  return Object.values(rooms)
    .filter(r => r.settings.isPublic && r.state === 'lobby' && r.players.length < MAX_PLAYERS)
    .map(r => {
      const host = getPlayer(r, r.adminCid);
      return {
        id: r.id,
        host: host ? host.name : '?',
        hostAvatar: host ? host.avatar : '⚽',
        count: r.players.length,
        max: MAX_PLAYERS,
        mode: r.settings.mode,
        categories: r.settings.categories.length
      };
    });
}

function broadcastPublicRooms() { io.emit('public rooms', publicRoomsList()); }

function systemMsg(room, text) {
  const msg = { system: true, text, t: Date.now() };
  room.chat.push(msg);
  if (room.chat.length > 80) room.chat.shift();
  io.to(room.id).emit('chat', msg);
}

// -----------------------------------------------------------------------------
//  Estado que ve cada jugador (personalizado: nadie ve el rol de otro)
// -----------------------------------------------------------------------------
function viewFor(room, cid) {
  const g = room.game;
  const me = getPlayer(room, cid);
  const view = {
    serverNow: Date.now(),
    me: cid,
    room: {
      id: room.id,
      adminCid: room.adminCid,
      state: room.state,
      settings: room.settings,
      players: room.players.map(p => ({
        cid: p.cid, name: p.name, avatar: p.avatar, color: p.color,
        score: p.score, alive: p.alive, connected: p.connected, ready: !!p.ready
      }))
    },
    game: null
  };
  if (!g) return view;

  const amImpostor = g.impostors.includes(cid);
  const over = g.phase === 'over';
  let role;
  if (g.mode === 'infiltrado') {
    // El infiltrado cree que es un jugador normal
    role = { type: 'player', word: amImpostor ? g.decoy : g.word, category: g.categoryName, categoryEmoji: g.categoryEmoji };
  } else if (amImpostor) {
    role = {
      type: 'impostor',
      category: g.impostorHint ? g.categoryName : null,
      categoryEmoji: g.impostorHint ? g.categoryEmoji : '❓',
      teammates: g.impostors.filter(id => id !== cid).map(id => (getPlayer(room, id) || {}).name).filter(Boolean),
      canGuess: g.impostorGuess && !g.guessed.includes(cid) && !!(me && me.alive)
    };
  } else {
    role = { type: 'player', word: g.word, category: g.categoryName, categoryEmoji: g.categoryEmoji };
  }
  role.detective = g.detective === cid;

  view.game = {
    mode: g.mode,
    phase: g.phase,
    round: g.round,
    maxRounds: g.maxRounds,
    phaseEndsAt: g.phaseEndsAt,
    phaseDuration: g.phaseDuration,
    turnCid: g.phase === 'clues' ? g.order[g.turnIdx] : null,
    order: g.order,
    clues: g.clues,
    voteOptions: g.voteOptions,
    voters: Object.keys(g.votes),
    myVote: g.votes[cid] || null,
    tie: g.tie,
    result: g.result,
    lastChanceCid: g.lastChanceCid,
    impostorCount: g.mode === 'caos' && !over ? '?' : g.impostors.length,
    clueWords: g.clueWords,
    detectiveName: g.detective ? (getPlayer(room, g.detective) || {}).name : null,
    role,
    over: over ? Object.assign({}, g.over, { youWereImpostor: amImpostor }) : null
  };
  return view;
}

function sync(room) {
  room.players.forEach(p => {
    if (p.connected && p.sid) io.to(p.sid).emit('state', viewFor(room, p.cid));
  });
}

// -----------------------------------------------------------------------------
//  Motor del juego
// -----------------------------------------------------------------------------
function clearTimer(room) {
  if (room.timer) { clearTimeout(room.timer); room.timer = null; }
}

function setPhase(room, phase, seconds, onEnd) {
  const g = room.game;
  clearTimer(room);
  g.phase = phase;
  g.phaseDuration = seconds;
  g.phaseEndsAt = seconds ? Date.now() + seconds * 1000 : null;
  room.players.forEach(p => { p.ready = false; });
  if (seconds && onEnd) {
    const token = (g.phaseToken = (g.phaseToken || 0) + 1);
    room.timer = setTimeout(() => {
      if (room.game === g && g.phaseToken === token) onEnd();
    }, seconds * 1000);
  }
  sync(room);
}

function startGame(room) {
  const s = room.settings;
  const mode = s.mode;
  const players = room.players.filter(p => p.connected);
  const min = DATA.MODES[mode].minPlayers;
  if (players.length < min) return `El modo ${DATA.MODES[mode].name} necesita al menos ${min} jugadores.`;

  // Saca de la sala a los desconectados
  room.players = players;
  room.players.forEach(p => { p.alive = true; p.ready = false; });

  const pick = DATA.pickWord(s.categories);
  const n = players.length;
  let numImpostors = 1;
  if (mode === 'doble') numImpostors = 2;
  if (mode === 'caos') {
    const maxImp = Math.max(1, Math.floor((n - 1) / 2));
    numImpostors = Math.min(maxImp, DATA.pickRandom([0, 1, 1, 1, 2, 2, 3]));
  }
  const shuffled = DATA.shuffle(players.map(p => p.cid));
  const impostors = shuffled.slice(0, numImpostors);
  const civilians = shuffled.slice(numImpostors);

  const fast = mode === 'relampago';
  room.state = 'playing';
  room.game = {
    mode,
    word: pick.word,
    decoy: pick.decoy,
    categoryId: pick.categoryId,
    categoryName: pick.categoryName,
    categoryEmoji: pick.categoryEmoji,
    impostors,
    detective: mode === 'detective' ? DATA.pickRandom(civilians) : null,
    impostorHint: mode === 'ciego' ? false : s.impostorHint,
    impostorGuess: mode === 'infiltrado' ? false : s.impostorGuess,
    clueTime: fast ? Math.max(10, Math.round(s.clueTime / 2)) : s.clueTime,
    discussTime: fast ? Math.max(15, Math.round(s.discussTime / 2)) : s.discussTime,
    voteTime: fast ? Math.max(10, Math.round(s.voteTime / 2)) : s.voteTime,
    maxRounds: fast ? Math.min(2, s.maxRounds) : s.maxRounds,
    clueWords: mode === 'emoji' ? 5 : s.clueWords,
    round: 0,
    order: [],
    turnIdx: 0,
    clues: [],
    votes: {},
    voteOptions: [],
    tie: null,
    result: null,
    guessed: [],
    lastChanceCid: null,
    startOffset: Math.floor(Math.random() * n),
    over: null
  };
  console.log(`[${room.id}] Partida: ${mode} | ${pick.categoryName} → ${pick.word} | impostores: ${impostors.length}`);
  systemMsg(room, `🎬 ¡Arranca la partida! Modo ${DATA.MODES[mode].emoji} ${DATA.MODES[mode].name}`);
  setPhase(room, 'reveal', 10, () => startRound(room));
  broadcastPublicRooms();
  return null;
}

function startRound(room) {
  const g = room.game;
  g.round += 1;
  g.tie = null;
  g.result = null;
  g.votes = {};
  const alive = alivePlayers(room).map(p => p.cid);
  if (g.round === 1 || !g.order || !g.order.length) {
    // El orden de la primera ronda queda fijo para toda la partida.
    const off = (g.startOffset || 0) % alive.length;
    g.order = alive.slice(off).concat(alive.slice(0, off));
  } else {
    // Rondas siguientes: mismo orden, solo salen los que ya no están vivos.
    const aliveSet = new Set(alive);
    g.order = g.order.filter(cid => aliveSet.has(cid));
    alive.forEach(cid => { if (!g.order.includes(cid)) g.order.push(cid); });
  }
  g.turnIdx = 0;
  systemMsg(room, `🔁 Ronda ${g.round} de ${g.maxRounds}: ¡a dar pistas!`);
  nextClueTurn(room, true);
}

function nextClueTurn(room, first) {
  const g = room.game;
  if (!first) g.turnIdx += 1;
  // Saltar jugadores que ya no están vivos
  while (g.turnIdx < g.order.length) {
    const p = getPlayer(room, g.order[g.turnIdx]);
    if (p && p.alive) break;
    g.turnIdx += 1;
  }
  if (g.turnIdx >= g.order.length) return startDiscussion(room);
  const turnCid = g.order[g.turnIdx];
  const p = getPlayer(room, turnCid);
  // Si está desconectado le damos menos tiempo
  const t = p && p.connected ? g.clueTime : Math.min(8, g.clueTime);
  setPhase(room, 'clues', t, () => {
    const pl = getPlayer(room, turnCid);
    g.clues.push({ round: g.round, cid: turnCid, name: pl ? pl.name : '?', avatar: pl ? pl.avatar : '❔', clue: null });
    nextClueTurn(room);
  });
}

function startDiscussion(room) {
  const g = room.game;
  setPhase(room, 'discussion', g.discussTime, () => startVoting(room));
}

function startVoting(room, candidates) {
  const g = room.game;
  g.votes = {};
  const alive = alivePlayers(room).map(p => p.cid);
  g.voteOptions = candidates ? candidates.slice() : alive.slice();
  if (!candidates) g.voteOptions.push('skip');
  g.tie = candidates ? candidates.slice() : null;
  const t = candidates ? Math.max(10, Math.round(g.voteTime * 0.7)) : g.voteTime;
  setPhase(room, candidates ? 'revote' : 'voting', t, () => resolveVotes(room));
}

function allVoted(room) {
  const g = room.game;
  return alivePlayers(room).filter(p => p.connected).every(p => g.votes[p.cid]);
}

function resolveVotes(room) {
  const g = room.game;
  const counts = {};
  alivePlayers(room).forEach(p => {
    const v = g.votes[p.cid];
    if (!v) return;
    const weight = g.detective === p.cid ? 2 : 1;
    counts[v] = (counts[v] || 0) + weight;
  });
  let max = 0;
  let top = [];
  Object.entries(counts).forEach(([id, c]) => {
    if (c > max) { max = c; top = [id]; } else if (c === max) top.push(id);
  });
  const tally = Object.entries(counts).map(([id, c]) => ({
    cid: id, name: id === 'skip' ? 'Saltar' : ((getPlayer(room, id) || {}).name || '?'), votes: c
  })).sort((a, b) => b.votes - a.votes);

  if (top.length === 0) {
    g.result = { type: 'novotes', tally };
    return afterResult(room, null, false);
  }
  if (top.length > 1) {
    const realCandidates = top.filter(id => id !== 'skip');
    if (g.phase === 'voting' && realCandidates.length >= 2) {
      systemMsg(room, `⚖️ ¡Empate! Desempate entre ${realCandidates.map(id => getPlayer(room, id).name).join(', ')}`);
      return startVoting(room, realCandidates);
    }
    g.result = { type: 'tie', tally };
    return afterResult(room, null, false);
  }
  const chosen = top[0];
  if (chosen === 'skip') {
    g.result = { type: 'skip', tally };
    return afterResult(room, null, true);
  }
  const p = getPlayer(room, chosen);
  p.alive = false;
  const wasImpostor = g.impostors.includes(chosen);
  g.result = {
    type: 'expelled', tally, cid: chosen, name: p.name, avatar: p.avatar, wasImpostor,
    word: g.mode === 'infiltrado' && wasImpostor ? g.decoy : null
  };
  systemMsg(room, `🟥 ${p.name} fue expulsado/a. ${wasImpostor ? '¡ERA IMPOSTOR!' : 'Era inocente...'}`);
  afterResult(room, chosen, false);
}

function afterResult(room, expelledCid, skipped) {
  const g = room.game;
  setPhase(room, 'result', 6, () => {
    // Caos sin impostores
    if (g.impostors.length === 0) {
      if (skipped) return endGame(room, 'players', '¡No había impostor y lo descubrieron! 🧠');
      if (expelledCid) return endGame(room, 'chaos', '¡NO HABÍA IMPOSTOR! Expulsaron a un inocente. Gana el Caos 🌀');
    }
    // Última oportunidad del impostor expulsado
    if (expelledCid && g.impostors.includes(expelledCid) && g.impostorGuess && !g.guessed.includes(expelledCid)) {
      g.lastChanceCid = expelledCid;
      return setPhase(room, 'lastchance', 25, () => {
        g.lastChanceCid = null;
        continueOrEnd(room);
      });
    }
    continueOrEnd(room);
  });
}

function checkWinner(room) {
  const g = room.game;
  if (!g || g.impostors.length === 0) return null;
  const alive = alivePlayers(room);
  const aliveImp = alive.filter(p => g.impostors.includes(p.cid)).length;
  const aliveCiv = alive.length - aliveImp;
  if (aliveImp === 0) return { winner: 'players', msg: g.impostors.length > 1 ? '¡Atraparon a todos los impostores! 🎉' : '¡Atraparon al impostor! 🎉' };
  if (aliveImp >= aliveCiv) return { winner: 'impostor', msg: 'Los impostores son mayoría. ¡Ganan los impostores! 😈' };
  return null;
}

function continueOrEnd(room) {
  const g = room.game;
  const w = checkWinner(room);
  if (w) return endGame(room, w.winner, w.msg);
  if (g.impostors.length === 0 && alivePlayers(room).length <= 2) {
    return endGame(room, 'chaos', 'Quedan muy pocos jugadores... no había impostor. Gana el Caos 🌀');
  }
  if (g.round >= g.maxRounds) {
    if (g.impostors.length === 0) return endGame(room, 'chaos', 'Se terminaron las rondas y nadie se dio cuenta de que no había impostor 🌀');
    return endGame(room, 'impostor', `El impostor sobrevivió ${g.maxRounds} rondas. ¡Ganan los impostores! 😈`);
  }
  startRound(room);
}

function endGame(room, winner, message, extra) {
  const g = room.game;
  if (!g || g.phase === 'over') return;
  clearTimer(room);
  // Puntos
  room.players.forEach(p => {
    const isImp = g.impostors.includes(p.cid);
    if (winner === 'players' && !isImp) p.score += 1 + (g.detective === p.cid ? 1 : 0);
    if (winner === 'impostor' && isImp) p.score += extra && extra.guessedBy === p.cid ? 4 : 3;
  });
  g.over = {
    winner,
    message,
    word: g.word,
    decoy: g.mode === 'infiltrado' ? g.decoy : null,
    category: `${g.categoryEmoji} ${g.categoryName}`,
    impostors: g.impostors.map(id => {
      const p = getPlayer(room, id);
      return p ? { name: p.name, avatar: p.avatar } : { name: '?', avatar: '❔' };
    }),
    guessedBy: extra && extra.guessedName ? extra.guessedName : null
  };
  room.state = 'over';
  systemMsg(room, `🏁 ${message} La palabra era: ${g.word}`);
  setPhase(room, 'over', 0);
  console.log(`[${room.id}] Fin: ${winner} — ${message}`);
}

function backToLobby(room) {
  clearTimer(room);
  room.game = null;
  room.state = 'lobby';
  room.players = room.players.filter(p => p.connected);
  room.players.forEach(p => { p.alive = true; p.ready = false; });
  if (!getPlayer(room, room.adminCid) && room.players[0]) room.adminCid = room.players[0].cid;
  sync(room);
  broadcastPublicRooms();
}

// Elimina a un jugador de una partida en curso (abandono / adivinanza fallida)
function eliminateMidGame(room, cid, reason) {
  const g = room.game;
  const p = getPlayer(room, cid);
  if (!g || !p || !p.alive || g.phase === 'over') return;
  p.alive = false;
  systemMsg(room, reason);
  const w = checkWinner(room);
  if (w) return endGame(room, w.winner, w.msg);
  if (alivePlayers(room).length < 2) return endGame(room, 'chaos', 'No quedan suficientes jugadores.');
  if (g.phase === 'clues' && g.order[g.turnIdx] === cid) return nextClueTurn(room);
  if ((g.phase === 'voting' || g.phase === 'revote')) {
    g.voteOptions = g.voteOptions.filter(id => id !== cid);
    delete g.votes[cid];
    if (allVoted(room)) return resolveVotes(room);
  }
  if (g.phase === 'lastchance' && g.lastChanceCid === cid) {
    g.lastChanceCid = null;
    return continueOrEnd(room);
  }
  sync(room);
}

// -----------------------------------------------------------------------------
//  Salas: entrar / salir
// -----------------------------------------------------------------------------
function createRoom(socket, isPublic) {
  const id = genCode();
  const room = {
    id,
    adminCid: socket.data.cid,
    players: [],
    settings: sanitizeSettings({ isPublic }, DEFAULT_SETTINGS),
    state: 'lobby',
    game: null,
    timer: null,
    chat: []
  };
  rooms[id] = room;
  joinRoom(socket, room);
  console.log(`[${id}] Sala ${isPublic ? 'pública' : 'privada'} creada por ${socket.data.name}`);
  broadcastPublicRooms();
}

function joinRoom(socket, room) {
  leaveCurrentRoom(socket);
  const cid = socket.data.cid;
  let p = getPlayer(room, cid);
  if (!p) {
    if (room.state !== 'lobby') return socket.emit('toast', { type: 'error', text: 'La partida ya empezó. Esperá a que termine.' });
    if (room.players.length >= MAX_PLAYERS) return socket.emit('toast', { type: 'error', text: 'La sala está llena.' });
    p = { cid, sid: socket.id, name: socket.data.name, avatar: socket.data.avatar, color: socket.data.color, score: 0, alive: true, connected: true, ready: false };
    room.players.push(p);
    systemMsg(room, `👋 ${p.name} entró a la sala`);
  } else {
    p.sid = socket.id;
    p.connected = true;
    p.name = socket.data.name;
    p.avatar = socket.data.avatar;
    p.color = socket.data.color;
    if (p.graceTimer) { clearTimeout(p.graceTimer); p.graceTimer = null; }
    systemMsg(room, `🔌 ${p.name} volvió`);
  }
  socket.join(room.id);
  socket.data.roomId = room.id;
  socket.emit('joined', { roomId: room.id, chat: room.chat.filter(m => !m.ghost) });
  sync(room);
  broadcastPublicRooms();
}

function removePlayer(room, cid) {
  const idx = room.players.findIndex(p => p.cid === cid);
  if (idx === -1) return;
  const [p] = room.players.splice(idx, 1);
  if (p.graceTimer) clearTimeout(p.graceTimer);
  if (room.players.length === 0) {
    clearTimer(room);
    delete rooms[room.id];
    console.log(`[${room.id}] Sala eliminada (vacía)`);
    broadcastPublicRooms();
    return;
  }
  systemMsg(room, `🚪 ${p.name} salió de la sala`);
  if (room.adminCid === cid) {
    const next = room.players.find(x => x.connected) || room.players[0];
    room.adminCid = next.cid;
    systemMsg(room, `👑 ${next.name} es el nuevo admin`);
  }
  sync(room);
  broadcastPublicRooms();
}

function leaveCurrentRoom(socket) {
  const roomId = socket.data.roomId;
  if (!roomId || !rooms[roomId]) return;
  const room = rooms[roomId];
  const cid = socket.data.cid;
  socket.leave(roomId);
  socket.data.roomId = null;
  if (room.game && room.game.phase !== 'over') {
    const p = getPlayer(room, cid);
    if (p) {
      eliminateMidGame(room, cid, `🏃 ${p.name} abandonó la partida`);
      p.connected = false;
    }
    if (room.players.every(x => !x.connected)) { clearTimer(room); delete rooms[room.id]; return; }
    if (room.adminCid === cid) {
      const next = room.players.find(x => x.connected);
      if (next) room.adminCid = next.cid;
    }
    sync(room);
  } else {
    removePlayer(room, cid);
  }
}

// -----------------------------------------------------------------------------
//  Socket.IO
// -----------------------------------------------------------------------------
io.on('connection', (socket) => {
  socket.data.lastReact = 0;
  socket.data.lastChat = 0;

  socket.on('hello', (info) => {
    info = info || {};
    socket.data.cid = cleanText(info.cid, 40) || socket.id;
    socket.data.name = cleanText(info.name, 16) || `Jugador${Math.floor(Math.random() * 900 + 100)}`;
    socket.data.avatar = cleanText(info.avatar, 8) || '⚽';
    socket.data.color = /^#[0-9a-f]{6}$/i.test(info.color || '') ? info.color : '#22c55e';
    socket.emit('welcome', { serverNow: Date.now(), totalWords: DATA.totalItems() });
    socket.emit('public rooms', publicRoomsList());
    // Reconexión automática a la sala en la que estaba
    for (const room of Object.values(rooms)) {
      const p = getPlayer(room, socket.data.cid);
      if (p && !p.connected) return joinRoom(socket, room);
    }
  });

  socket.on('update profile', (info) => {
    info = info || {};
    if (info.name) socket.data.name = cleanText(info.name, 16) || socket.data.name;
    if (info.avatar) socket.data.avatar = cleanText(info.avatar, 8) || socket.data.avatar;
    if (/^#[0-9a-f]{6}$/i.test(info.color || '')) socket.data.color = info.color;
    const room = rooms[socket.data.roomId];
    if (room) {
      const p = getPlayer(room, socket.data.cid);
      if (p) { p.name = socket.data.name; p.avatar = socket.data.avatar; p.color = socket.data.color; sync(room); }
    }
  });

  const requireHello = (fn) => (...args) => { if (socket.data.cid) fn(...args); };

  socket.on('create room', requireHello((opts) => createRoom(socket, !!(opts && opts.isPublic))));

  socket.on('join room', requireHello((code) => {
    code = cleanText(code, 10).toUpperCase();
    const room = rooms[code];
    if (!room) return socket.emit('toast', { type: 'error', text: `No existe la sala ${code}` });
    joinRoom(socket, room);
  }));

  socket.on('quick play', requireHello(() => {
    const list = publicRoomsList().sort((a, b) => b.count - a.count);
    if (list.length) return joinRoom(socket, rooms[list[0].id]);
    createRoom(socket, true);
  }));

  socket.on('get public rooms', () => socket.emit('public rooms', publicRoomsList()));

  socket.on('leave room', () => {
    leaveCurrentRoom(socket);
    socket.emit('left');
  });

  const withRoom = (fn) => (...args) => {
    const room = rooms[socket.data.roomId];
    if (!room) return;
    const me = getPlayer(room, socket.data.cid);
    if (!me) return;
    fn(room, me, ...args);
  };
  const isAdmin = (room) => room.adminCid === socket.data.cid;

  socket.on('update settings', withRoom((room, me, settings) => {
    if (!isAdmin(room) || room.state !== 'lobby') return;
    room.settings = sanitizeSettings(settings, room.settings);
    sync(room);
    broadcastPublicRooms();
  }));

  socket.on('kick', withRoom((room, me, cid) => {
    if (!isAdmin(room) || room.state !== 'lobby' || cid === me.cid) return;
    const p = getPlayer(room, cid);
    if (!p) return;
    const s = io.sockets.sockets.get(p.sid);
    removePlayer(room, cid);
    if (s) { s.leave(room.id); s.data.roomId = null; s.emit('kicked'); }
  }));

  socket.on('make admin', withRoom((room, me, cid) => {
    if (!isAdmin(room) || !getPlayer(room, cid)) return;
    room.adminCid = cid;
    systemMsg(room, `👑 ${getPlayer(room, cid).name} ahora es admin`);
    sync(room);
  }));

  socket.on('start game', withRoom((room) => {
    if (!isAdmin(room) || room.state === 'playing') return;
    const err = startGame(room);
    if (err) socket.emit('toast', { type: 'error', text: err });
  }));

  socket.on('back to lobby', withRoom((room) => {
    if (!isAdmin(room) || room.state !== 'over') return;
    backToLobby(room);
  }));

  socket.on('reset scores', withRoom((room) => {
    if (!isAdmin(room) || room.state === 'playing') return;
    room.players.forEach(p => { p.score = 0; });
    sync(room);
  }));

  socket.on('ready', withRoom((room, me) => {
    const g = room.game;
    if (!g || !['reveal', 'discussion'].includes(g.phase) || (!me.alive && g.phase !== 'reveal')) return;
    me.ready = !me.ready;
    const relevant = room.players.filter(p => p.connected && (g.phase === 'reveal' || p.alive));
    const readyCount = relevant.filter(p => p.ready).length;
    const needed = g.phase === 'discussion' ? Math.ceil(relevant.length * 0.66) : relevant.length;
    if (readyCount >= needed) {
      if (g.phase === 'reveal') return startRound(room);
      if (g.phase === 'discussion') return startVoting(room);
    }
    sync(room);
  }));

  socket.on('clue', withRoom((room, me, text) => {
    const g = room.game;
    if (!g || g.phase !== 'clues' || g.order[g.turnIdx] !== me.cid) return;
    const clue = cleanText(text, 40);
    if (!clue) return;
    if (g.mode === 'emoji') {
      if (!EMOJI_RE.test(clue) || NON_EMOJI_RE.test(clue.replace(/[⃣️#*]/g, ''))) {
        return socket.emit('toast', { type: 'error', text: 'Modo Solo Emojis: ¡solo podés usar emojis! 😅' });
      }
    } else {
      const words = clue.split(' ').filter(Boolean);
      if (words.length > g.clueWords) {
        return socket.emit('toast', { type: 'error', text: `Máximo ${g.clueWords} palabra(s).` });
      }
      // No se puede decir la palabra secreta
      const secret = DATA.normalize(g.impostors.includes(me.cid) && g.mode === 'infiltrado' ? g.decoy : g.word);
      const nc = DATA.normalize(clue);
      if (secret.split(' ').some(t => t.length >= 4 && nc.split(' ').includes(t))) {
        return socket.emit('toast', { type: 'error', text: '¡No podés decir la palabra secreta! 🙊' });
      }
    }
    g.clues.push({ round: g.round, cid: me.cid, name: me.name, avatar: me.avatar, clue });
    io.to(room.id).emit('fx', { type: 'clue', name: me.name });
    nextClueTurn(room);
  }));

  socket.on('vote', withRoom((room, me, target) => {
    const g = room.game;
    if (!g || !['voting', 'revote'].includes(g.phase) || !me.alive) return;
    if (!g.voteOptions.includes(target)) return;
    if (target === me.cid) return socket.emit('toast', { type: 'error', text: 'No podés votarte a vos mismo 🤨' });
    g.votes[me.cid] = target;
    if (allVoted(room)) return resolveVotes(room);
    sync(room);
  }));

  socket.on('guess', withRoom((room, me, text) => {
    const g = room.game;
    if (!g || !g.impostors.includes(me.cid) || !g.impostorGuess || g.guessed.includes(me.cid)) return;
    const isLastChance = g.phase === 'lastchance' && g.lastChanceCid === me.cid;
    const midGame = ['clues', 'discussion', 'voting', 'revote'].includes(g.phase) && me.alive;
    if (!isLastChance && !midGame) return;
    const guess = cleanText(text, 40);
    if (!guess) return;
    g.guessed.push(me.cid);
    if (DATA.guessMatches(guess, g.word)) {
      systemMsg(room, `🎯 ${me.name} adivinó la palabra: "${guess}"`);
      io.to(room.id).emit('fx', { type: 'guess-right', name: me.name });
      return endGame(room, 'impostor', `¡${me.name} era impostor y ADIVINÓ la palabra! 🎯`, { guessedBy: me.cid, guessedName: me.name });
    }
    io.to(room.id).emit('fx', { type: 'guess-wrong', name: me.name });
    if (isLastChance) {
      systemMsg(room, `❌ ${me.name} intentó adivinar "${guess}"... y falló`);
      g.lastChanceCid = null;
      return continueOrEnd(room);
    }
    eliminateMidGame(room, me.cid, `❌ ${me.name} se la jugó con "${guess}"... ¡y falló! Era impostor y queda eliminado/a.`);
  }));

  socket.on('chat', withRoom((room, me, text) => {
    const now = Date.now();
    if (now - socket.data.lastChat < 600) return;
    socket.data.lastChat = now;
    const msg = cleanText(text, 160);
    if (!msg) return;
    const g = room.game;
    const playing = g && g.phase !== 'over';
    // Chat disponible en todas las fases (lobby, revelar, pistas, discusión, votación…).
    const ghost = playing && !me.alive;
    const m = { name: me.name, avatar: me.avatar, color: me.color, text: msg, ghost, t: now };
    if (ghost) {
      room.players.filter(p => !p.alive && p.connected).forEach(p => io.to(p.sid).emit('chat', m));
      return;
    }
    room.chat.push(m);
    if (room.chat.length > 80) room.chat.shift();
    io.to(room.id).emit('chat', m);
  }));

  socket.on('react', withRoom((room, me, emoji) => {
    const now = Date.now();
    if (now - socket.data.lastReact < 350 || !REACTIONS.includes(emoji)) return;
    socket.data.lastReact = now;
    io.to(room.id).emit('react', { emoji, name: me.name });
  }));

  socket.on('disconnect', () => {
    const room = rooms[socket.data.roomId];
    if (!room) return;
    const p = getPlayer(room, socket.data.cid);
    if (!p || p.sid !== socket.id) return;
    if (room.game && room.game.phase !== 'over') {
      // Damos tiempo para reconectar (ej: se bloqueó el celular)
      p.connected = false;
      systemMsg(room, `📵 ${p.name} se desconectó... (${RECONNECT_GRACE_MS / 1000}s para volver)`);
      p.graceTimer = setTimeout(() => {
        p.graceTimer = null;
        if (!rooms[room.id] || p.connected) return;
        eliminateMidGame(room, p.cid, `💤 ${p.name} no volvió y queda fuera de la partida`);
        if (room.players.every(x => !x.connected)) { clearTimer(room); delete rooms[room.id]; }
      }, RECONNECT_GRACE_MS);
      if (room.adminCid === p.cid) {
        const next = room.players.find(x => x.connected);
        if (next) room.adminCid = next.cid;
      }
      const g = room.game;
      if ((g.phase === 'voting' || g.phase === 'revote') && allVoted(room)) return resolveVotes(room);
      sync(room);
    } else {
      removePlayer(room, p.cid);
    }
  });
});

server.listen(PORT, () => {
  console.log(`⚽ Impostor Fútbol PRO escuchando en http://localhost:${PORT}`);
  console.log(`   ${DATA.CATEGORIES.length} categorías · ${DATA.totalItems()} palabras · ${Object.keys(DATA.MODES).length} modos`);
});
