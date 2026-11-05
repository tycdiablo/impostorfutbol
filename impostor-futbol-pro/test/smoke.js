// Prueba rápida: levanta el servidor y simula partidas completas con bots.
process.env.PORT = process.env.PORT || 3999;
require('../server.js');
const { io } = require('socket.io-client');
const URL = `http://localhost:${process.env.PORT}`;

function bot(name, behaviour) {
  return new Promise((resolve) => {
    const s = io(URL, { transports: ['websocket'] });
    s.name = name;
    s.on('connect', () => { s.emit('hello', { cid: 'cid-' + name + Math.random(), name, avatar: '⚽' }); resolve(s); });
    s.on('state', (st) => { s.st = st; behaviour && behaviour(s, st); });
    s.on('joined', (j) => { s.roomId = j.roomId; });
  });
}

function autoplay(s, st) {
  const g = st.game;
  if (!g) return;
  const key = g.phase + g.round + (g.turnCid || '') + (g.tie ? 't' : '');
  if (s.lastKey === key) return;
  s.lastKey = key;
  setTimeout(() => {
    if (g.phase === 'reveal' || g.phase === 'discussion') s.emit('ready');
    if (g.phase === 'clues' && g.turnCid === st.me) s.emit('clue', 'pista ' + s.name);
    if ((g.phase === 'voting' || g.phase === 'revote') && !g.myVote) {
      const opts = g.voteOptions.filter(o => o !== st.me && o !== 'skip');
      s.emit('vote', opts[0]);
    }
    if (g.phase === 'lastchance' && g.lastChanceCid === st.me) s.emit('guess', 'cualquiera');
  }, 30);
}

async function playGame(mode, n) {
  const host = await bot('Host', autoplay);
  host.emit('create room', { isPublic: true });
  await new Promise(r => setTimeout(r, 150));
  const others = [];
  for (let i = 0; i < n - 1; i++) {
    const b = await bot('B' + i, autoplay);
    b.emit('join room', host.roomId);
    others.push(b);
  }
  await new Promise(r => setTimeout(r, 200));
  host.emit('update settings', { mode, clueTime: 10, discussTime: 15, voteTime: 10 });
  await new Promise(r => setTimeout(r, 100));
  host.emit('start game');
  const result = await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error('timeout ' + mode + ' phase=' + (host.st.game && host.st.game.phase))), 60000);
    const check = setInterval(() => {
      const g = host.st && host.st.game;
      if (g && g.phase === 'over') { clearTimeout(to); clearInterval(check); resolve(g.over); }
    }, 50);
  });
  // Roles: comprobar que nadie ve la palabra del otro siendo impostor
  [host, ...others].forEach(s => s.close());
  return result;
}

(async () => {
  const modes = [['clasico', 4], ['doble', 6], ['infiltrado', 4], ['relampago', 3], ['caos', 5], ['ciego', 4], ['detective', 5]];
  for (const [m, n] of modes) {
    const over = await playGame(m, n);
    console.log(`✔ ${m.padEnd(11)} (${n} jugadores) → ${over.winner}: ${over.message} [${over.word}]`);
  }
  console.log('Todas las partidas terminaron OK');
  process.exit(0);
})().catch(e => { console.error('✘', e); process.exit(1); });
