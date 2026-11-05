// =============================================================================
//  MODO LEGACY — Las mismas reglas, tiempos y eventos que el Impostor Fútbol
//  original, pero con todas las categorías nuevas. Vive en el namespace /legacy.
//
//  Reglas originales:
//   - 3 a 15 jugadores, 1 impostor que NO sabe nada (ni la categoría)
//   - 12s para pensar, 30s por pista (1 o 2 palabras), 45s de discusión,
//     30s de votación, 20s de desempate (si sigue el empate se va el primero)
//   - Si expulsan al impostor ganan los jugadores; si queda 1 vs 1 gana el impostor
//   - Las rondas siguen hasta que pase una de esas dos cosas
// =============================================================================
module.exports = function setupLegacy(io, DATA) {
  const nsp = io.of('/legacy');
  const rooms = {};
  const TIMES = { thinking: 12, clue: 30, discussion: 45, voting: 30, tie: 20 };
  const MAX = 15;

  // Opciones de categoría: todas, por grupo o una sola
  function resolveCategories(choice) {
    if (!choice || choice === 'all') return DATA.CATEGORIES.map(c => c.id);
    if (choice.startsWith('group:')) {
      const g = choice.slice(6);
      const ids = DATA.CATEGORIES.filter(c => c.group === g).map(c => c.id);
      return ids.length ? ids : DATA.CATEGORIES.map(c => c.id);
    }
    return DATA.BY_ID[choice] ? [choice] : DATA.CATEGORIES.map(c => c.id);
  }
  function choiceLabel(choice) {
    if (!choice || choice === 'all') return 'Todas las categorías';
    if (choice.startsWith('group:')) { const g = DATA.GROUPS[choice.slice(6)]; return g ? `${g.emoji} ${g.name}` : 'Todas'; }
    const c = DATA.BY_ID[choice];
    return c ? `${c.emoji} ${c.name}` : 'Todas';
  }

  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const genId = () => {
    let id;
    do { id = Math.random().toString(36).substring(2, 9).toUpperCase(); } while (rooms[id] || id.length < 7);
    return id;
  };
  const active = (room) => room.players.filter(p => !p.eliminated);
  const playerList = (room) => room.players.map(p => ({ id: p.id, username: p.username, eliminated: !!p.eliminated }));
  const publicRooms = () => Object.values(rooms).filter(r => !r.isPrivate && !r.gameStarted).map(r => ({ id: r.id, playersCount: r.players.length, category: choiceLabel(r.category) }));
  const sendSettings = (room) => nsp.to(room.id).emit('room settings', { category: room.category, categoryLabel: choiceLabel(room.category), adminId: room.adminId });

  function startPhaseTimer(room, phase, seconds, onEnd) {
    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    nsp.to(room.id).emit('phase timer', { phase, duration: seconds });
    const round = room.currentRound;
    room.phaseTimer = setTimeout(() => { if (room.currentRound === round && rooms[room.id]) onEnd(); }, seconds * 1000);
  }

  function startClueGiving(room) {
    const r = room.currentRound;
    r.phase = 'clue-giving';
    r.clues = [];
    r.votes = {};
    r.order = active(room).map(p => p.id);
    r.turn = 0;
    nsp.to(room.id).emit('start clue giving');
    nextTurn(room);
  }

  function nextTurn(room) {
    const r = room.currentRound;
    while (r.turn < r.order.length) {
      const p = room.players.find(x => x.id === r.order[r.turn]);
      if (p && !p.eliminated) break;
      r.turn++;
    }
    if (r.turn >= r.order.length) return startDiscussion(room);
    const p = room.players.find(x => x.id === r.order[r.turn]);
    nsp.to(room.id).emit('your turn for clue', p.id, p.username);
    startPhaseTimer(room, 'clue-turn', TIMES.clue, () => {
      r.clues.push({ playerId: p.id, username: p.username, clue: '[No dio pista]' });
      nsp.to(room.id).emit('new clue', { username: p.username, clue: '[No dio pista]' });
      r.turn++;
      nextTurn(room);
    });
  }

  function startDiscussion(room) {
    const r = room.currentRound;
    r.phase = 'discussion';
    nsp.to(room.id).emit('start discussion', r.clues);
    startPhaseTimer(room, 'discussion', TIMES.discussion, () => startVoting(room));
  }

  function startVoting(room) {
    const r = room.currentRound;
    r.phase = 'voting';
    r.votes = {};
    nsp.to(room.id).emit('start voting', active(room).map(p => ({ id: p.id, username: p.username })));
    startPhaseTimer(room, 'voting', TIMES.voting, () => countVotes(room, true));
  }

  function tally(room) {
    const r = room.currentRound;
    const counts = {};
    active(room).forEach(p => { const v = r.votes[p.id]; if (v) counts[v] = (counts[v] || 0) + 1; });
    let max = 0, cands = [];
    Object.entries(counts).forEach(([id, c]) => { if (c > max) { max = c; cands = [id]; } else if (c === max) cands.push(id); });
    return { counts, cands };
  }

  // timerEnded: true cuando se acabó el tiempo de la fase
  function countVotes(room, timerEnded) {
    const r = room.currentRound;
    const { counts, cands } = tally(room);
    if (r.phase === 'voting') {
      if (cands.length > 1) {
        r.phase = 'tie-breaker';
        r.tieCandidates = cands;
        nsp.to(room.id).emit('vote tie', { candidates: cands, voteCounts: counts, currentPlayers: active(room).map(p => ({ id: p.id, username: p.username })) });
        return startPhaseTimer(room, 'tie-breaker', TIMES.tie, () => countVotes(room, true));
      }
      if (cands.length === 1) return expel(room, cands[0], counts);
      nsp.to(room.id).emit('game continues', 'No hubo votos suficientes. El juego continúa.');
      return startClueGiving(room);
    }
    if (r.phase === 'tie-breaker') {
      if (cands.length === 1) return expel(room, cands[0], counts);
      if (!timerEnded) return; // se sigue esperando cambios de voto
      // Como en el original: si sigue el empate, se expulsa al primero de la lista
      const first = cands.length ? cands[0] : r.tieCandidates[0];
      return expel(room, first, counts);
    }
  }

  function expel(room, id, counts) {
    const r = room.currentRound;
    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    r.phase = 'results';
    const p = room.players.find(x => x.id === id);
    if (!p) {
      nsp.to(room.id).emit('game continues', 'El jugador a expulsar ya no está. El juego continúa.');
      return startClueGiving(room);
    }
    p.eliminated = true;
    const wasImpostor = id === r.impostorId;
    nsp.to(room.id).emit('vote results', { expelledPlayer: p.username, expelledPlayerId: id, impostorRevealed: wasImpostor, voteCounts: counts });
    nsp.to(room.id).emit('update room players', playerList(room));
    const impName = (room.players.find(x => x.id === r.impostorId) || {}).username || 'Desconocido';
    setTimeout(() => {
      if (!rooms[room.id] || room.currentRound !== r) return;
      if (wasImpostor) return endGame(room, 'players', `¡El impostor era ${p.username}! ¡Los jugadores ganaron!`);
      if (active(room).length <= 2) return endGame(room, 'impostor', `¡El impostor ${impName} ha ganado!`);
      nsp.to(room.id).emit('game continues', `El jugador expulsado ${p.username} NO era el impostor. ¡El juego continúa!`);
      startClueGiving(room);
    }, 4000);
  }

  function endGame(room, winner, message) {
    const r = room.currentRound;
    if (!r) return;
    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    const impostor = (room.players.find(x => x.id === r.impostorId) || {}).username || 'Desconocido';
    nsp.to(room.id).emit('game over', { winner, message, impostorRevealed: impostor, target: r.targetPlayer, category: r.categoryName });
    room.gameStarted = false;
    room.currentRound = null;
    room.players = room.players.filter(p => !p.gone);
    room.players.forEach(p => { p.eliminated = false; });
    nsp.emit('public rooms updated', publicRooms());
  }

  function createRoom(socket, isPrivate) {
    leave(socket);
    const id = genId();
    rooms[id] = { id, players: [{ id: socket.id, username: socket.username }], isPrivate, gameStarted: false, adminId: socket.id, currentRound: null, phaseTimer: null, category: 'all' };
    socket.join(id);
    socket.roomId = id;
    socket.emit('room created', { roomId: id, players: playerList(rooms[id]), adminId: socket.id });
    sendSettings(rooms[id]);
    if (!isPrivate) nsp.emit('public rooms updated', publicRooms());
  }

  function joinRoom(socket, id, wantPrivate) {
    const room = rooms[id];
    if (!room) return socket.emit('join room error', 'Sala no encontrada.');
    if (wantPrivate !== null && room.isPrivate !== wantPrivate) return socket.emit('join room error', wantPrivate ? 'Esa sala no es privada.' : 'Esa sala no es pública.');
    if (room.players.length >= MAX) return socket.emit('join room error', 'La sala está llena.');
    if (room.gameStarted) return socket.emit('join room error', 'El juego ya empezó en esa sala.');
    if (room.players.some(p => p.id === socket.id)) return;
    leave(socket);
    room.players.push({ id: socket.id, username: socket.username });
    socket.join(id);
    socket.roomId = id;
    socket.emit('joined room', { roomId: id, players: playerList(room), adminId: room.adminId });
    nsp.to(id).emit('update room players', playerList(room));
    sendSettings(room);
    nsp.emit('public rooms updated', publicRooms());
  }

  function leave(socket) {
    const room = rooms[socket.roomId];
    socket.roomId = null;
    if (!room) return;
    socket.leave(room.id);
    const idx = room.players.findIndex(p => p.id === socket.id);
    if (idx === -1) return;
    const p = room.players[idx];
    if (room.gameStarted && room.currentRound) {
      p.eliminated = true;
      p.gone = true;
      nsp.to(room.id).emit('player eliminated', p.username);
      nsp.to(room.id).emit('update room players', playerList(room));
      const r = room.currentRound;
      const impName = (room.players.find(x => x.id === r.impostorId) || {}).username || 'Desconocido';
      if (room.players.every(x => x.gone)) { clearTimeout(room.phaseTimer); delete rooms[room.id]; return; }
      if (p.id === r.impostorId) endGame(room, 'players', `El impostor ${p.username} abandonó la partida. ¡Los jugadores ganaron!`);
      else if (active(room).length < 3) endGame(room, 'impostor', `Juego terminado. El impostor ${impName} gana porque quedan pocos jugadores.`);
      else if (r.phase === 'clue-giving' && r.order[r.turn] === p.id) { r.turn++; nextTurn(room); }
      else if (r.phase === 'voting' && Object.keys(r.votes).length >= active(room).length) countVotes(room, false);
    } else {
      room.players.splice(idx, 1);
      if (!room.players.length) { delete rooms[room.id]; nsp.emit('public rooms updated', publicRooms()); return; }
      nsp.to(room.id).emit('update room players', playerList(room));
    }
    if (room.adminId === socket.id) {
      const next = room.players.find(x => !x.gone);
      if (next) { room.adminId = next.id; nsp.to(next.id).emit('you are admin'); sendSettings(room); }
    }
    nsp.emit('public rooms updated', publicRooms());
  }

  nsp.on('connection', (socket) => {
    socket.username = 'Jugador ' + Math.floor(Math.random() * 1000);

    socket.on('set username', (name) => { socket.username = clean(name, 15) || socket.username; });
    socket.on('create private room', () => createRoom(socket, true));
    socket.on('create public room', () => createRoom(socket, false));
    socket.on('join private room', (id) => joinRoom(socket, clean(id, 10).toUpperCase(), true));
    socket.on('join public room', (id) => joinRoom(socket, clean(id, 10).toUpperCase(), false));
    socket.on('join room', (id) => joinRoom(socket, clean(id, 10).toUpperCase(), null));
    socket.on('get public rooms', () => socket.emit('public rooms list', publicRooms()));
    socket.on('leave room', () => leave(socket));
    socket.on('disconnect', () => leave(socket));

    socket.on('set category', (choice) => {
      const room = rooms[socket.roomId];
      if (!room || room.adminId !== socket.id || room.gameStarted) return;
      room.category = typeof choice === 'string' ? choice : 'all';
      sendSettings(room);
      nsp.emit('public rooms updated', publicRooms());
    });

    socket.on('start game', () => {
      const room = rooms[socket.roomId];
      if (!room || room.adminId !== socket.id) return socket.emit('game error', 'No eres el creador de la sala o la sala no existe.');
      if (room.gameStarted) return socket.emit('game error', 'El juego ya ha comenzado en esta sala.');
      if (room.players.length < 3) return socket.emit('game error', 'Se necesitan al menos 3 jugadores para empezar el juego.');
      const pick = DATA.pickWord(resolveCategories(room.category));
      const impostor = room.players[Math.floor(Math.random() * room.players.length)];
      room.gameStarted = true;
      room.players.forEach(p => { p.eliminated = false; });
      room.currentRound = { targetPlayer: pick.word, categoryName: `${pick.categoryEmoji} ${pick.categoryName}`, impostorId: impostor.id, clues: [], votes: {}, phase: 'thinking', order: [], turn: 0 };
      nsp.to(room.id).emit('game starting', 'El juego comenzará en breve...');
      room.players.forEach(p => {
        if (p.id === impostor.id) nsp.to(p.id).emit('game started', { role: 'impostor' });
        else nsp.to(p.id).emit('game started', { role: 'player', target: pick.word, category: room.currentRound.categoryName });
      });
      nsp.emit('public rooms updated', publicRooms());
      startPhaseTimer(room, 'thinking', TIMES.thinking, () => startClueGiving(room));
    });

    socket.on('send clue', (clue) => {
      const room = rooms[socket.roomId];
      const r = room && room.currentRound;
      if (!r || r.phase !== 'clue-giving') return socket.emit('game error', 'No es el momento de dar pistas.');
      if (r.order[r.turn] !== socket.id) return socket.emit('game error', 'No es tu turno de dar pista.');
      const c = clean(clue, 20);
      const words = c.split(' ').filter(Boolean);
      if (words.length < 1 || words.length > 2) return socket.emit('game error', 'Tu pista debe ser de 1 o 2 palabras.');
      r.clues.push({ playerId: socket.id, username: socket.username, clue: c });
      nsp.to(room.id).emit('new clue', { username: socket.username, clue: c });
      r.turn++;
      nextTurn(room);
    });

    socket.on('chat message', (msg) => {
      const room = rooms[socket.roomId];
      const r = room && room.currentRound;
      if (!r || r.phase !== 'discussion') return;
      const m = clean(msg, 100);
      if (m) nsp.to(room.id).emit('chat message', { username: socket.username, message: m });
    });

    socket.on('cast vote', (target) => {
      const room = rooms[socket.roomId];
      const r = room && room.currentRound;
      if (!r || r.phase !== 'voting') return socket.emit('game error', 'No es el momento de votar.');
      if (target === socket.id) return socket.emit('game error', 'No puedes votarte a ti mismo.');
      const me = room.players.find(p => p.id === socket.id);
      if (!me || me.eliminated || !active(room).some(p => p.id === target)) return;
      r.votes[socket.id] = target;
      if (active(room).every(p => r.votes[p.id])) { clearTimeout(room.phaseTimer); countVotes(room, false); }
    });

    socket.on('change vote', (target) => {
      const room = rooms[socket.roomId];
      const r = room && room.currentRound;
      if (!r || r.phase !== 'tie-breaker') return socket.emit('game error', 'No es el momento de cambiar el voto.');
      if (target === socket.id) return socket.emit('game error', 'No puedes votarte a ti mismo.');
      const me = room.players.find(p => p.id === socket.id);
      if (!me || me.eliminated || !active(room).some(p => p.id === target)) return;
      r.votes[socket.id] = target;
      nsp.to(room.id).emit('vote changed', { voterId: socket.id, newVote: target, voterName: socket.username, newVoteName: (room.players.find(p => p.id === target) || {}).username });
      countVotes(room, false);
    });

    socket.on('back to lobby request', () => {
      const room = rooms[socket.roomId];
      if (!room || room.adminId !== socket.id || room.gameStarted) return;
      nsp.to(room.id).emit('back to lobby', { adminId: room.adminId });
      nsp.to(room.id).emit('update room players', playerList(room));
      sendSettings(room);
    });
  });
};
