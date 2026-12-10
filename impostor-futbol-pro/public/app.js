/* =========================================================================
   IMPOSTOR FÚTBOL PRO — App principal (navegación, perfil, online, extras)
   ========================================================================= */
(function () {
  'use strict';
  const D = window.IMPOSTOR_DATA;
  const { store, sound } = FX;

  // ------------------------------------------------------------ HELPERS
  const $ = (id) => document.getElementById(id);
  function h(tag, attrs, ...children) {
    const e = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'style') e.setAttribute('style', v);
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, '');
        else e.setAttribute(k, v);
      }
    }
    children.flat().forEach(c => { if (c != null && c !== false) e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return e;
  }
  function avatar(p, cls) { return h('span', { class: 'av ' + (cls || ''), style: `--c:${p.color || '#22c55e'}` }, p.avatar || '⚽'); }
  const fmtGroup = (g) => (D.GROUPS[g] ? D.GROUPS[g].emoji + ' ' + D.GROUPS[g].name : g);

  // ------------------------------------------------------------ NAVEGACIÓN
  let currentScreen = null;
  const screenHooks = {};
  function go(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = $('screen-' + name);
    if (!el) return;
    el.classList.add('active');
    currentScreen = name;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (screenHooks[name]) screenHooks[name]();
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (!g) return;
    if (['lobby', 'game'].includes(currentScreen) && g.dataset.go === 'home' && S && S.room) {
      if (!confirm('¿Salir de la sala?')) return;
      socket && socket.emit('leave room');
      S = null;
    }
    sound.play('click');
    go(g.dataset.go);
  });

  // ------------------------------------------------------------ PERFIL
  const AVATARS = ['⚽', '🥅', '🧤', '👟', '🏆', '🥇', '🐐', '🦁', '🐯', '🦅', '🐺', '🦈', '🐉', '🦊', '🐻', '🐼', '🐸', '🐵', '🤖', '👽', '🤠', '🥷', '🧙', '🦸', '🕵️', '👑', '🔥', '⚡', '🌟', '💎', '🍕', '🌮', '🧉', '🍔', '🎸', '🎩', '😎', '🤡', '👻', '💀'];
  const COLORS = ['#22c55e', '#3b82f6', '#ef4444', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#64748b', '#eab308', '#0ea5e9', '#84cc16'];
  let profile = store.get('profile', null);
  if (!profile || !profile.cid) {
    profile = Object.assign({ cid: 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36), name: '', avatar: AVATARS[(Math.random() * 12) | 0], color: COLORS[(Math.random() * COLORS.length) | 0] }, profile || {});
  }

  function renderProfileEditor() {
    $('name-input').value = profile.name || '';
    renderProfilePickers();
  }
  function renderProfilePickers() {
    const ag = $('avatar-grid'); ag.innerHTML = '';
    AVATARS.forEach(a => ag.appendChild(h('button', {
      class: 'avatar-opt' + (profile.avatar === a ? ' sel' : ''), onclick: () => { profile.avatar = a; sound.play('pop'); renderProfilePickers(); }
    }, a)));
    const cr = $('color-row'); cr.innerHTML = '';
    COLORS.forEach(c => cr.appendChild(h('button', {
      class: 'color-opt' + (profile.color === c ? ' sel' : ''), style: `background:${c}`, 'aria-label': c, onclick: () => { profile.color = c; sound.play('click'); renderProfilePickers(); }
    })));
  }
  screenHooks.profile = renderProfileEditor;

  function renderProfileChip() {
    const chip = $('profile-chip');
    chip.innerHTML = '';
    chip.appendChild(avatar(profile));
    chip.appendChild(h('b', null, profile.name));
    chip.classList.toggle('hidden', !profile.name);
  }
  $('profile-chip').addEventListener('click', () => {
    if (S && S.room) return FX.toast('Salí de la sala para editar tu perfil', 'info');
    go('profile');
  });

  $('save-profile-btn').addEventListener('click', () => {
    const name = $('name-input').value.replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!name) { FX.shake($('name-input')); return FX.toast('Poné un nombre 😉', 'error'); }
    profile.name = name;
    store.set('profile', profile);
    renderProfileChip();
    if (socket && socket.connected) { socket.emit('hello', profile); socket.emit('update profile', profile); }
    sound.play('whistle');
    if (pendingRoom) { const c = pendingRoom; pendingRoom = null; go('online'); joinWhenReady(c); } else go('home');
  });
  $('name-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('save-profile-btn').click(); });

  // ------------------------------------------------------------ ESTADÍSTICAS Y LOGROS
  const DEFAULT_STATS = { games: 0, wins: 0, onlineGames: 0, localGames: 0, impostorGames: 0, impostorWins: 0, guessesRight: 0, detectiveWins: 0, streak: 0, bestStreak: 0, triviaBest: 0, clues: 0, chaosGames: 0, modes: {} };
  function getStats() { return Object.assign({}, DEFAULT_STATS, store.get('stats', {})); }
  function recordGame(r) {
    const s = getStats();
    s.games++;
    if (r.online) s.onlineGames++; else s.localGames++;
    if (r.wasImpostor) s.impostorGames++;
    if (r.mode) { s.modes[r.mode] = (s.modes[r.mode] || 0) + 1; if (r.mode === 'caos') s.chaosGames++; }
    if (r.won != null) {
      if (r.won) { s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); if (r.wasImpostor) s.impostorWins++; if (r.detective) s.detectiveWins++; }
      else s.streak = 0;
    }
    if (r.guessed) s.guessesRight++;
    store.set('stats', s);
    checkAchievements();
  }
  function bumpStat(key, n) { const s = getStats(); s[key] = (s[key] || 0) + (n || 1); store.set('stats', s); checkAchievements(); }

  const ACHIEVEMENTS = [
    { id: 'first', e: '🥇', name: 'Debut en primera', desc: 'Jugá tu primera partida', ok: s => s.games >= 1 },
    { id: 'ten', e: '🔟', name: 'Habitué', desc: 'Jugá 10 partidas', ok: s => s.games >= 10 },
    { id: 'fifty', e: '🏟️', name: 'Socio vitalicio', desc: 'Jugá 50 partidas', ok: s => s.games >= 50 },
    { id: 'hundred', e: '💯', name: 'Leyenda del club', desc: 'Jugá 100 partidas', ok: s => s.games >= 100 },
    { id: 'imp', e: '😈', name: 'Lobo con piel de cordero', desc: 'Ganá siendo impostor', ok: s => s.impostorWins >= 1 },
    { id: 'imp5', e: '🎭', name: 'Actor de Hollywood', desc: 'Ganá 5 veces siendo impostor', ok: s => s.impostorWins >= 5 },
    { id: 'guess', e: '🎯', name: 'Francotirador', desc: 'Adiviná la palabra siendo impostor', ok: s => s.guessesRight >= 1 },
    { id: 'streak3', e: '🔥', name: 'Racha ganadora', desc: 'Ganá 3 partidas seguidas', ok: s => s.bestStreak >= 3 },
    { id: 'streak7', e: '🌋', name: 'Invicto', desc: 'Ganá 7 partidas seguidas', ok: s => s.bestStreak >= 7 },
    { id: 'det', e: '🔎', name: 'Sherlock', desc: 'Ganá siendo Detective', ok: s => s.detectiveWins >= 1 },
    { id: 'chaos', e: '🌀', name: 'Sobreviviente del Caos', desc: 'Jugá una partida en modo Caos', ok: s => s.chaosGames >= 1 },
    { id: 'local', e: '📱', name: 'Fiesta en casa', desc: 'Jugá 5 partidas en modo local', ok: s => s.localGames >= 5 },
    { id: 'online', e: '🌐', name: 'Internacional', desc: 'Jugá 5 partidas online', ok: s => s.onlineGames >= 5 },
    { id: 'allmodes', e: '🎮', name: 'Todoterreno', desc: 'Jugá los 8 modos', ok: s => Object.keys(D.MODES).every(m => s.modes[m]) },
    { id: 'trivia', e: '🧠', name: 'Enciclopedia', desc: 'Hacé 10 aciertos seguidos en el Calentamiento', ok: s => s.triviaBest >= 10 },
    { id: 'clues', e: '🗣️', name: 'Charlatán', desc: 'Dá 25 pistas online', ok: s => s.clues >= 25 },
    { id: 'theme', e: '🎨', name: 'Decorador', desc: 'Cambiá el fondo del juego', ok: () => FX.prefs.theme !== 'estadio' }
  ];
  function checkAchievements() {
    const s = getStats();
    const got = store.get('ach', []);
    ACHIEVEMENTS.forEach(a => {
      if (!got.includes(a.id) && a.ok(s)) {
        got.push(a.id);
        setTimeout(() => { FX.toast(`🏅 ¡Logro desbloqueado! ${a.e} ${a.name}`, 'ok', 4500); sound.play('reveal'); }, 1200);
      }
    });
    store.set('ach', got);
  }

  screenHooks.stats = function () {
    const s = getStats();
    const grid = $('stats-grid'); grid.innerHTML = '';
    const winRate = s.games ? Math.round((s.wins / s.games) * 100) : 0;
    [['Partidas', s.games], ['Victorias', s.wins], ['% victorias', winRate + '%'], ['Como impostor', s.impostorGames], ['Ganadas de impostor', s.impostorWins], ['Palabras adivinadas', s.guessesRight], ['Mejor racha', s.bestStreak], ['Online / Local', s.onlineGames + ' / ' + s.localGames], ['Récord calentamiento', s.triviaBest]]
      .forEach(([k, v]) => grid.appendChild(h('div', { class: 'stat' }, h('b', null, v), h('span', { class: 'muted small' }, k))));
    const got = store.get('ach', []);
    const ach = $('achievements'); ach.innerHTML = '';
    ach.appendChild(h('p', { class: 'muted small' }, `${got.length} de ${ACHIEVEMENTS.length} desbloqueados`));
    ACHIEVEMENTS.forEach(a => ach.appendChild(h('div', { class: 'ach' + (got.includes(a.id) ? '' : ' locked') }, h('span', { class: 'e' }, a.e), h('div', null, h('b', null, a.name), h('div', { class: 'muted small' }, a.desc)))));
  };
  $('reset-stats-btn').addEventListener('click', () => {
    if (!confirm('¿Borrar todas tus estadísticas y logros?')) return;
    store.set('stats', {}); store.set('ach', []);
    screenHooks.stats();
  });

  // ------------------------------------------------------------ INICIO
  screenHooks.home = function () {
    const pills = $('home-pills'); pills.innerHTML = '';
    [['📚', D.CATEGORIES.length + ' categorías'], ['🔤', D.totalItems().toLocaleString('es') + ' palabras'], ['🎮', Object.keys(D.MODES).length + ' modos'], ['🎨', FX.THEMES.length + ' fondos']]
      .forEach(([e, t]) => pills.appendChild(h('span', { class: 'pill' }, e, ' ', t)));
    $('home-cat-count').textContent = `${D.CATEGORIES.length} categorías, ${D.totalItems().toLocaleString('es')} palabras`;
    checkAchievements();
  };

  // ------------------------------------------------------------ CATEGORÍAS
  let catTab = 'all';
  let openCat = null;
  screenHooks.categories = function () {
    const tabs = $('cat-tabs'); tabs.innerHTML = '';
    [['all', '🌟 Todas']].concat(Object.entries(D.GROUPS).map(([k, g]) => [k, g.emoji + ' ' + g.name])).forEach(([k, label]) => {
      tabs.appendChild(h('button', { class: 'tab' + (catTab === k ? ' on' : ''), onclick: () => { catTab = k; screenHooks.categories(); } }, label));
    });
    const list = $('cat-list'); list.innerHTML = '';
    D.CATEGORIES.filter(c => catTab === 'all' || c.group === catTab).forEach(c => {
      const card = h('div', { class: 'card', style: 'margin:0' },
        h('div', { class: 'cat-card', onclick: () => { openCat = openCat === c.id ? null : c.id; sound.play('pop'); screenHooks.categories(); } },
          h('span', { class: 'e' }, c.emoji),
          h('div', null, h('b', null, c.name), h('span', { class: 'muted small' }, `${c.items.length} palabras · ${c.desc}`))));
      if (openCat === c.id) {
        const cloud = h('div', { class: 'word-cloud' });
        c.items.forEach((w, i) => { const s = h('span', null, w); s.style.animationDelay = Math.min(i * 12, 600) + 'ms'; cloud.appendChild(s); });
        card.appendChild(cloud);
      }
      list.appendChild(card);
    });
  };
  $('cat-search').addEventListener('input', (e) => {
    const q = D.normalize(e.target.value);
    const out = $('cat-search-results'); out.innerHTML = '';
    if (q.length < 2) return;
    const res = [];
    D.CATEGORIES.forEach(c => c.items.forEach(w => { if (D.normalize(w).includes(q)) res.push([w, c]); }));
    if (!res.length) out.appendChild(h('span', { class: 'muted' }, 'Sin resultados 🤷'));
    res.slice(0, 80).forEach(([w, c]) => out.appendChild(h('span', { title: c.name }, `${w} · ${c.emoji}`)));
    if (res.length > 80) out.appendChild(h('span', { class: 'muted' }, `+${res.length - 80} más`));
  });

  // ------------------------------------------------------------ MODOS
  screenHooks.modes = function () {
    const list = $('modes-list'); list.innerHTML = '';
    Object.entries(D.MODES).forEach(([id, m]) => list.appendChild(h('div', { class: 'card', style: 'margin:0' },
      h('div', { style: 'font-size:2.6rem' }, m.emoji),
      h('h3', null, m.name),
      h('p', null, m.desc),
      h('span', { class: 'pill' }, `👥 ${m.minPlayers}+ jugadores`), ' ',
      h('span', { class: 'pill' }, '🌐 Online'))));
    list.appendChild(h('div', { class: 'card', style: 'margin:0' },
      h('div', { style: 'font-size:2.6rem' }, '📱'),
      h('h3', null, 'Modo local + Rondas Especiales'),
      h('p', null, 'En un solo celular, como el original: elegís cuántos jugadores e impostores, si el impostor sabe que lo es, y podés activar Rondas Especiales (todos impostores, nadie impostor, todos menos uno, o todos con palabra distinta).'),
      h('span', { class: 'pill' }, '📱 Local')));
  };

  // ------------------------------------------------------------ CALENTAMIENTO (TRIVIA)
  let trivia = { streak: 0, q: null, answered: false };
  function newTrivia() {
    const cat = D.pickRandom(D.CATEGORIES);
    const word = D.pickRandom(cat.items);
    const containing = new Set(D.CATEGORIES.filter(c => c.items.includes(word)).map(c => c.id));
    const others = D.shuffle(D.CATEGORIES.filter(c => !containing.has(c.id))).slice(0, 3);
    trivia.q = { word, correct: containing, options: D.shuffle([cat].concat(others)) };
    trivia.answered = false;
    renderTrivia();
  }
  function renderTrivia() {
    const st = $('trivia-stage'); st.innerHTML = '';
    const q = trivia.q;
    st.appendChild(h('div', { class: 'muted small' }, `Racha: ${trivia.streak} · Récord: ${getStats().triviaBest}`));
    st.appendChild(h('div', { class: 'word-reveal', style: 'font-family:var(--font-display);font-size:clamp(2rem,9vw,3.4rem);color:var(--accent2);margin:14px 0' }, q.word));
    const grid = h('div', { class: 'mode-grid' });
    q.options.forEach(c => {
      const ok = q.correct.has(c.id);
      const b = h('button', {
        class: 'mode-card' + (trivia.answered && ok ? ' sel' : ''), disabled: trivia.answered,
        onclick: () => {
          trivia.answered = true;
          if (ok) {
            trivia.streak++; sound.play('pop'); FX.particles.burst({ count: 50, power: 7 });
            const s = getStats(); if (trivia.streak > s.triviaBest) { s.triviaBest = trivia.streak; store.set('stats', s); checkAchievements(); }
          } else { trivia.streak = 0; sound.play('error'); FX.shake(st); b.style.borderColor = 'var(--danger)'; }
          renderTrivia();
          if (!ok) b.style.borderColor = 'var(--danger)';
        }
      }, h('span', { class: 'e' }, c.emoji), h('b', null, c.name));
      grid.appendChild(b);
    });
    st.appendChild(grid);
    if (trivia.answered) st.appendChild(h('button', { class: 'btn primary', style: 'margin-top:14px', onclick: newTrivia }, 'Siguiente ➜'));
  }
  screenHooks.trivia = newTrivia;

  // =====================================================================
  //  ONLINE (Socket.IO)
  // =====================================================================
  const REACTIONS = ['😂', '🤔', '😱', '🔥', '👀', '🤡', '🐐', '⚽', '🟥', '🟨', '👏', '💀'];
  const EMOJI_KEYS = ['⚽', '🥅', '🧤', '👟', '🏆', '🇦🇷', '🇧🇷', '🇪🇸', '🇫🇷', '🇩🇪', '🇮🇹', '🏴', '🇵🇹', '🇺🇾', '👑', '🐐', '🔥', '⚡', '🦁', '🐯', '🦅', '💙', '❤️', '🤍', '💛', '🖤', '🧔', '👴', '👶', '🏃', '🎯', '🧠', '💪', '🥇', '🌍', '🏟️', '📺', '💰', '😈', '🧉'];
  const SERVER = (window.IMPOSTOR_SERVER_URL || '').replace(/\/$/, '');
  let socket = null;
  let S = null; // estado de la sala que manda el servidor
  let prev = null;
  let clockOffset = 0;
  let pendingRoom = null;
  let recordedGames = new Set();
  let lastSettingsKey = '';

  function setConn(on, text) {
    $('conn-dot').classList.toggle('on', on);
    $('conn-text').textContent = text;
  }

  function loadSocketIO() {
    return new Promise((resolve, reject) => {
      if (window.io) return resolve();
      const s = document.createElement('script');
      s.src = (SERVER || '') + '/socket.io/socket.io.js';
      s.onload = resolve;
      s.onerror = () => {
        const c = document.createElement('script');
        c.src = 'https://cdn.jsdelivr.net/npm/socket.io-client@4.8.1/dist/socket.io.min.js';
        c.onload = resolve; c.onerror = reject;
        document.head.appendChild(c);
      };
      document.head.appendChild(s);
    });
  }

  let pendingAction = null;

  function socketOpts() {
    // Timeout largo y reintentos: un servidor gratuito (ej: Render) puede tardar
    // hasta ~1 minuto en despertar desde cero la primera vez.
    return { reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000, reconnectionDelayMax: 5000, timeout: 30000 };
  }

  function connect() {
    if (socket) return;
    loadSocketIO().then(() => {
      if (socket) return;
      const opts = socketOpts();
      socket = SERVER ? window.io(SERVER, opts) : window.io(opts);
      bindSocket();
    }).catch(() => setConn(false, 'sin servidor online (el modo local funciona igual)'));
  }

  function joinWhenReady(code) {
    if (socket && socket.connected && socket.helloDone) return socket.emit('join room', code);
    pendingRoom = code;
  }

  // Si ya estamos conectados (y el servidor nos saludó), ejecuta ya.
  // Si no, reintenta conectar y encola la acción: se ejecuta sola apenas
  // llega el 'welcome' (ver bindSocket), en vez de fallar al toque — esto pasa
  // mucho cuando el servidor está dormido y tarda en despertar.
  function needOnline(action) {
    if (socket && socket.connected && socket.helloDone) { if (action) action(); return true; }
    if (!socket) connect();
    else if (!socket.connected) socket.connect();
    if (action) pendingAction = action;
    setConn(false, 'conectando con el servidor…');
    FX.toast('Conectando con el servidor… esperá unos segundos ⏳', 'info');
    return false;
  }

  function showRoomsOffline() {
    const box = $('public-rooms');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(h('p', { class: 'muted' }, '📡 Sin conexión con el servidor por ahora. Tocá 🔄 para reintentar (si recién despierta puede tardar hasta 1 minuto).'));
  }

  function bindSocket() {
    socket.on('connect', () => {
      setConn(true, 'servidor online');
      socket.helloDone = false;
      if (profile.name) socket.emit('hello', profile);
    });
    socket.on('disconnect', () => { setConn(false, 'reconectando…'); showRoomsOffline(); });
    socket.on('connect_error', () => { setConn(false, 'sin servidor online (el modo local funciona igual)'); showRoomsOffline(); });
    socket.on('welcome', (w) => {
      socket.helloDone = true;
      clockOffset = w.serverNow - Date.now();
      if (pendingRoom && profile.name) { const c = pendingRoom; pendingRoom = null; socket.emit('join room', c); }
      if (pendingAction) { const a = pendingAction; pendingAction = null; a(); }
    });
    socket.on('toast', (t) => FX.toast(t.text, t.type));
    socket.on('public rooms', renderPublicRooms);
    socket.on('joined', (j) => {
      ['lobby-chat', 'game-chat'].forEach(id => { $(id).innerHTML = ''; });
      (j.chat || []).forEach(addChat);
      history.replaceState(null, '', '?room=' + j.roomId);
      sound.play('whistle');
    });
    socket.on('left', () => { S = null; prev = null; history.replaceState(null, '', location.pathname); go('online'); });
    socket.on('kicked', () => { S = null; prev = null; history.replaceState(null, '', location.pathname); FX.toast('El admin te sacó de la sala 🥾', 'error'); go('online'); });
    socket.on('state', onState);
    socket.on('chat', addChat);
    socket.on('react', (r) => { FX.floatReaction(r.emoji, r.name); sound.play('pop'); });
    socket.on('fx', (f) => {
      if (f.type === 'clue') sound.play('pop');
      if (f.type === 'guess-right') { FX.banner('🎯 ¡ADIVINÓ!', f.name); }
      if (f.type === 'guess-wrong') { FX.banner('❌ ¡FALLÓ!', f.name + ' quiso adivinar'); FX.shake(); }
    });
  }

  function renderPublicRooms(list) {
    const box = $('public-rooms'); box.innerHTML = '';
    if (!list.length) { box.appendChild(h('p', { class: 'muted' }, 'No hay salas públicas abiertas. ¡Creá una! 🏟️')); return; }
    list.forEach(r => box.appendChild(h('div', { class: 'room-item' },
      h('span', { class: 'av' }, r.hostAvatar),
      h('div', { class: 'info' }, h('b', null, `Sala de ${r.host}`), h('div', { class: 'muted small' }, `${D.MODES[r.mode].emoji} ${D.MODES[r.mode].name} · ${r.categories} categorías · ${r.count}/${r.max} 👥`)),
      h('button', { class: 'btn primary sm', onclick: () => needOnline(() => socket.emit('join room', r.id)) }, 'Entrar'))));
  }

  $('quick-play-btn').onclick = () => needOnline(() => socket.emit('quick play'));
  $('create-private-btn').onclick = () => needOnline(() => socket.emit('create room', { isPublic: false }));
  $('create-public-btn').onclick = () => needOnline(() => socket.emit('create room', { isPublic: true }));
  $('join-code-btn').onclick = () => {
    const code = $('join-code-input').value.trim().toUpperCase();
    if (!code) return FX.shake($('join-code-input'));
    needOnline(() => socket.emit('join room', code));
  };
  $('join-code-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('join-code-btn').click(); });
  $('refresh-rooms-btn').onclick = () => needOnline(() => socket.emit('get public rooms'));
  screenHooks.online = () => {
    if (socket && socket.connected && socket.helloDone) return socket.emit('get public rooms');
    if (!socket) connect();
    else if (!socket.connected) socket.connect();
    showRoomsOffline();
  };

  function leaveRoom() {
    if (!S) return go('online');
    if (S.room.state === 'playing' && !confirm('¿Abandonar la partida? Vas a quedar eliminado.')) return;
    socket.emit('leave room');
  }
  $('leave-btn').onclick = leaveRoom;
  $('game-leave-btn').onclick = leaveRoom;

  function inviteLink() { return location.origin + location.pathname + '?room=' + S.room.id; }
  function copy(text, msg) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => FX.toast(msg || '¡Copiado! 📋', 'ok')).catch(() => prompt('Copiá esto:', text));
  }
  $('copy-link-btn').onclick = () => copy(inviteLink(), '¡Link de invitación copiado! 🔗');
  $('lobby-code').onclick = () => copy(S.room.id, 'Código copiado 📋');
  $('share-btn').onclick = () => {
    const data = { title: 'Impostor Fútbol PRO', text: `¡Vení a jugar al Impostor Fútbol! Sala ${S.room.id} ⚽🕵️`, url: inviteLink() };
    if (navigator.share) navigator.share(data).catch(() => {}); else copy(data.text + ' ' + data.url);
  };

  // Chat
  function addChat(m) {
    ['lobby-chat', 'game-chat'].forEach(id => {
      const box = $(id);
      let node;
      if (m.system) node = h('div', { class: 'msg system' }, m.text);
      else node = h('div', { class: 'msg' + (m.ghost ? ' ghost' : '') }, avatar(m), h('div', { class: 'bubble' }, h('b', null, (m.ghost ? '👻 ' : '') + m.name), m.text));
      box.appendChild(node);
      while (box.children.length > 120) box.firstChild.remove();
      box.scrollTop = box.scrollHeight;
    });
    if (!m.system && S && m.name !== profile.name) sound.play('tick');
  }
  document.querySelectorAll('form[data-chat]').forEach(f => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = f.querySelector('input');
    const text = inp.value.trim();
    if (!text || !socket) return;
    socket.emit('chat', text);
    inp.value = '';
  }));

  // Reacciones
  REACTIONS.forEach(r => $('react-bar').appendChild(h('button', { onclick: () => socket && socket.emit('react', r) }, r)));

  // ------------------------------------------------------------ ESTADO
  function me() { return S && S.room.players.find(p => p.cid === S.me); }
  function isAdmin() { return S && S.room.adminCid === S.me; }
  function pname(cid) { const p = S.room.players.find(x => x.cid === cid); return p ? p.name : '?'; }
  function pobj(cid) { return S.room.players.find(x => x.cid === cid) || { name: '?', avatar: '❔' }; }

  function onState(st) {
    prev = S;
    S = st;
    clockOffset = st.serverNow - Date.now();
    const roomState = st.room.state;
    if (roomState === 'lobby') {
      if (currentScreen !== 'lobby') go('lobby');
      renderLobby();
    } else {
      if (currentScreen !== 'game') go('game');
      renderGame();
      triggerFx();
    }
  }

  // ------------------------------------------------------------ LOBBY
  function renderLobby() {
    const r = S.room;
    $('lobby-code').textContent = r.id;
    $('lobby-visibility').textContent = r.settings.isPublic ? '🌍 Pública' : '🔒 Privada';
    $('lobby-count').textContent = `(${r.players.length}/16)`;
    $('reset-scores-btn').classList.toggle('hidden', !isAdmin());
    $('reset-scores-btn').onclick = () => socket.emit('reset scores');
    const grid = $('lobby-players'); grid.innerHTML = '';
    r.players.forEach(p => {
      const tile = h('div', { class: 'player-tile' + (p.cid === S.me ? ' me' : '') + (p.connected ? '' : ' off') },
        p.cid === r.adminCid ? h('span', { class: 'crown' }, '👑') : null,
        avatar(p, 'lg'), h('span', { class: 'name' }, p.name), h('span', { class: 'score' }, `⭐ ${p.score} pts`));
      if (isAdmin() && p.cid !== S.me) {
        tile.appendChild(h('div', { class: 'tile-actions' },
          h('button', { class: 'btn sm ghost', title: 'Hacer admin', onclick: () => socket.emit('make admin', p.cid) }, '👑'),
          h('button', { class: 'btn sm ghost', title: 'Echar', onclick: () => confirm(`¿Echar a ${p.name}?`) && socket.emit('kick', p.cid) }, '🥾')));
      }
      grid.appendChild(tile);
    });
    const key = JSON.stringify(r.settings) + isAdmin();
    if (key !== lastSettingsKey) { lastSettingsKey = key; renderLobbySettings(); }
    const min = D.MODES[r.settings.mode].minPlayers;
    const startBtn = $('start-btn');
    startBtn.classList.toggle('hidden', !isAdmin());
    startBtn.disabled = r.players.length < min;
    $('lobby-wait').textContent = isAdmin()
      ? (r.players.length < min ? `Necesitás al menos ${min} jugadores para ${D.MODES[r.settings.mode].name}. ¡Invitá amigos!` : '¡Todo listo! Cuando quieras, arrancá 🔥')
      : `Esperando a que ${pname(r.adminCid)} arranque la partida… ⏳`;
  }
  $('start-btn').onclick = () => socket.emit('start game');

  function settingsEditor(container, settings, editable, onChange, opts) {
    opts = opts || {};
    container.innerHTML = '';
    container.appendChild(h('h3', null, opts.title || (editable ? '⚙️ Configuración' : '⚙️ Configuración (la elige el admin)')));
    // Modos
    if (!opts.noModes) {
      container.appendChild(h('label', { class: 'field' }, 'Modo de juego'));
      const mg = h('div', { class: 'mode-grid' });
      Object.entries(D.MODES).forEach(([id, m]) => mg.appendChild(h('button', {
        class: 'mode-card' + (settings.mode === id ? ' sel' : ''), disabled: !editable,
        onclick: () => onChange({ mode: id })
      }, h('span', { class: 'e' }, m.emoji), h('b', null, m.name), h('small', null, m.desc))));
      container.appendChild(mg);
    }

    // Categorías
    const selected = new Set(settings.categories);
    const total = D.CATEGORIES.filter(c => selected.has(c.id)).reduce((n, c) => n + c.items.length, 0);
    container.appendChild(h('label', { class: 'field' }, `Categorías (${selected.size}/${D.CATEGORIES.length} · ${total.toLocaleString('es')} palabras)`));
    if (editable) {
      container.appendChild(h('div', { class: 'row', style: 'margin-bottom:8px' },
        h('button', { class: 'btn sm', onclick: () => onChange({ categories: D.CATEGORIES.map(c => c.id) }) }, '✅ Todas'),
        h('button', { class: 'btn sm ghost', onclick: () => onChange({ categories: D.CATEGORIES.filter(c => c.group === 'jugadores' || c.group === 'paises').map(c => c.id) }) }, '⚽ Solo jugadores'),
        h('button', { class: 'btn sm ghost', onclick: () => onChange({ categories: [D.pickRandom(D.CATEGORIES).id] }) }, '🎲 Una al azar')));
    }
    Object.entries(D.GROUPS).forEach(([gid, g]) => {
      const cats = D.CATEGORIES.filter(c => c.group === gid);
      const allOn = cats.every(c => selected.has(c.id));
      const head = h('div', { class: 'cat-group-head' }, h('b', { class: 'small' }, g.emoji + ' ' + g.name));
      if (editable) head.appendChild(h('button', {
        class: 'btn sm ghost', onclick: () => {
          const next = new Set(selected);
          cats.forEach(c => allOn ? next.delete(c.id) : next.add(c.id));
          if (next.size) onChange({ categories: [...next] });
        }
      }, allOn ? 'Quitar grupo' : 'Todo el grupo'));
      const chips = h('div', { class: 'chips' });
      cats.forEach(c => chips.appendChild(h('button', {
        class: 'chip' + (selected.has(c.id) ? ' on' : ''), disabled: !editable,
        onclick: () => {
          const next = new Set(selected);
          if (next.has(c.id)) next.delete(c.id); else next.add(c.id);
          if (!next.size) return FX.toast('Tiene que haber al menos una categoría', 'error');
          onChange({ categories: [...next] });
        }
      }, c.emoji + ' ' + c.name, h('span', { class: 'n' }, c.items.length))));
      container.appendChild(h('div', { class: 'cat-group' }, head, chips));
    });

    // Sliders
    const sliders = opts.sliders || [
      ['clueTime', '⏱️ Tiempo por pista', 10, 90, 5, 's'],
      ['discussTime', '💬 Tiempo de discusión', 15, 300, 15, 's'],
      ['voteTime', '🗳️ Tiempo de votación', 10, 90, 5, 's'],
      ['maxRounds', '🔁 Rondas máximas', 1, 6, 1, ''],
      ['clueWords', '🔤 Palabras por pista', 1, 4, 1, '']
    ];
    if (sliders.length) container.appendChild(h('label', { class: 'field' }, 'Tiempos y reglas'));
    sliders.forEach(([key, label, min, max, step, unit]) => {
      const out = h('output', null, settings[key] + unit);
      const input = h('input', { type: 'range', min, max, step, value: settings[key], disabled: !editable });
      input.addEventListener('input', () => { out.textContent = input.value + unit; });
      input.addEventListener('change', () => onChange({ [key]: Number(input.value) }));
      container.appendChild(h('div', { class: 'slider-row' }, h('span', null, label), out, input));
    });
    const toggles = opts.toggles || [
      ['impostorHint', '🧭 El impostor ve la categoría'],
      ['impostorGuess', '🎯 El impostor puede adivinar la palabra'],
      ['isPublic', '🌍 Sala pública (aparece en la lista)']
    ];
    toggles.forEach(([key, label]) => {
      const cb = h('input', { type: 'checkbox', disabled: !editable });
      cb.checked = !!settings[key];
      cb.addEventListener('change', () => onChange({ [key]: cb.checked }));
      container.appendChild(h('label', { class: 'switch' }, h('span', null, label), cb));
    });
  }

  function renderLobbySettings() {
    settingsEditor($('lobby-settings'), S.room.settings, isAdmin(), (patch) => { sound.play('click'); socket.emit('update settings', patch); });
  }

  // ------------------------------------------------------------ PARTIDA ONLINE
  const PHASES = {
    reveal: '🃏 Mirá tu carta',
    clues: '🗣️ Ronda de pistas',
    discussion: '💬 ¡A discutir!',
    voting: '🗳️ Votación',
    revote: '⚖️ Desempate',
    result: '📢 Resultado',
    lastchance: '🎯 Última chance',
    over: '🏁 Final del partido'
  };
  let cardFlipped = false;
  let timerInt = null;
  let lastTickSec = null;

  function startTimer() {
    clearInterval(timerInt);
    const tick = () => {
      const g = S && S.game;
      const bar = $('timer-bar'), num = $('timer-num'), t = $('timer');
      if (!g || !g.phaseEndsAt) { num.textContent = g && g.phase === 'over' ? '🏁' : '∞'; bar.style.strokeDashoffset = 0; t.classList.remove('warn'); return; }
      const left = Math.max(0, (g.phaseEndsAt - (Date.now() + clockOffset)) / 1000);
      const sec = Math.ceil(left);
      num.textContent = sec;
      bar.style.strokeDashoffset = 213.6 * (1 - left / g.phaseDuration);
      const warn = sec <= 5 && sec > 0;
      t.classList.toggle('warn', warn);
      if (warn && lastTickSec !== sec) { lastTickSec = sec; sound.play('tick'); }
    };
    tick();
    timerInt = setInterval(tick, 200);
  }

  function renderGame() {
    const g = S.game;
    if (!g) return;
    const m = D.MODES[g.mode];
    const myP = me();
    const alive = myP && myP.alive;
    $('game-sub').textContent = `${m.emoji} ${m.name} · Ronda ${Math.max(1, g.round)}/${g.maxRounds} · Impostores: ${g.impostorCount}${g.detectiveName ? ' · 🔎 Detective: ' + g.detectiveName : ''}`;
    $('phase-title').textContent = PHASES[g.phase] || g.phase;
    startTimer();

    // ---- Carta de rol
    const ra = $('role-area'); ra.innerHTML = '';
    const role = g.role;
    const isImp = role.type === 'impostor';
    if (g.phase === 'reveal') {
      if (!prev || !prev.game || prev.game.phase !== 'reveal') cardFlipped = false;
      const back = isImp
        ? h('div', { class: 'role-face back impostor' }, h('div', { class: 'lbl' }, 'Sos el'), h('div', { class: 'word' }, '😈 IMPOSTOR'),
          h('div', { class: 'cat' }, role.category ? `Categoría: ${role.categoryEmoji} ${role.category}` : '🙈 Ni la categoría sabés'),
          role.teammates && role.teammates.length ? h('div', { class: 'small', style: 'margin-top:6px' }, `🤝 Tu compañero: ${role.teammates.join(', ')}`) : null)
        : h('div', { class: 'role-face back player' }, h('div', { class: 'lbl' }, role.detective ? '🔎 Sos el DETECTIVE (tu voto vale x2)' : 'La palabra secreta es'), h('div', { class: 'word' }, role.word),
          h('div', { class: 'cat' }, `${role.categoryEmoji} ${role.category}`));
      const card = h('div', { class: 'role-card' + (cardFlipped ? ' flipped' : '') },
        h('div', { class: 'role-face front' }, h('div', { class: 'big' }, '🃏'), h('b', null, 'TOCÁ PARA DAR VUELTA'), h('div', { class: 'hold-hint' }, '¡Que nadie más mire tu pantalla! 👀')), back);
      const wrap = h('div', { class: 'role-wrap', onclick: () => {
        cardFlipped = !cardFlipped;
        card.classList.toggle('flipped', cardFlipped);
        if (cardFlipped) { if (isImp) { sound.play('impostor'); FX.shake(); FX.flashRed(); } else sound.play('reveal'); FX.vibrate(60); }
      } }, card);
      ra.appendChild(wrap);
    } else if (g.phase !== 'over') {
      const mini = h('div', { class: 'role-mini ' + (isImp ? 'impostor' : 'player'), title: 'Tocá para espiar tu carta' },
        h('span', { style: 'font-size:1.6rem' }, isImp ? '😈' : (role.detective ? '🔎' : '🃏')),
        h('div', { style: 'flex:1;min-width:0' },
          h('div', { class: 'small' }, isImp ? 'Sos IMPOSTOR' + (role.category ? ` · ${role.categoryEmoji} ${role.category}` : '') : `${role.categoryEmoji} ${role.category}${role.detective ? ' · Detective x2' : ''}`),
          h('b', { class: 'blur', style: 'font-size:1.2rem' }, isImp ? (role.teammates && role.teammates.length ? 'Compañero: ' + role.teammates.join(', ') : '¡Disimulá!') : role.word)),
        !alive ? h('span', { class: 'pill' }, '💀 Eliminado') : null);
      mini.addEventListener('click', () => mini.classList.toggle('peek'));
      const wrapC = h('div', { class: 'card', style: 'padding:10px' }, mini);
      if (isImp && role.canGuess && ['clues', 'discussion', 'voting', 'revote'].includes(g.phase)) {
        wrapC.appendChild(guessForm('🎯 ¿Ya sabés la palabra? Si acertás ganás; si fallás, quedás afuera.'));
      }
      ra.appendChild(wrapC);
    }

    // ---- Panel de la fase
    const pa = $('phase-area'); pa.innerHTML = '';
    const card = h('div', { class: 'card' });
    pa.appendChild(card);
    const relevant = S.room.players.filter(p => p.connected && (g.phase === 'reveal' || p.alive));
    const readyCount = relevant.filter(p => p.ready).length;

    if (g.phase === 'reveal') {
      card.appendChild(h('p', { class: 'center' }, 'Memorizá tu carta. Cuando todos estén listos arranca la ronda de pistas.'));
      card.appendChild(h('div', { class: 'center' }, h('button', { class: 'btn big ' + (myP.ready ? 'ghost' : 'primary pulse'), onclick: () => socket.emit('ready') }, myP.ready ? `✔ Listo (${readyCount}/${relevant.length})` : `¡Estoy listo! (${readyCount}/${relevant.length})`)));
    } else if (g.phase === 'clues') {
      const mine = g.turnCid === S.me;
      const tp = pobj(g.turnCid);
      card.appendChild(h('div', { class: 'turn-banner' + (mine ? ' mine' : '') }, mine ? h('b', { style: 'font-size:1.3rem' }, '👉 ¡TE TOCA DAR UNA PISTA!') : h('span', null, avatar(tp), ' Turno de ', h('b', null, tp.name), ' … pensando 🤔')));
      if (mine) {
        const input = h('input', { type: 'text', maxlength: 40, placeholder: g.mode === 'emoji' ? 'Solo emojis 😎⚽🏆' : `Tu pista (máx. ${g.clueWords} palabra${g.clueWords > 1 ? 's' : ''})`, autocomplete: 'off' });
        const send = () => { const v = input.value.trim(); if (v) { socket.emit('clue', v); bumpStat('clues'); } };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
        card.appendChild(h('div', { class: 'row' }, h('div', { class: 'grow' }, input), h('button', { class: 'btn primary', onclick: send }, 'Enviar ➤')));
        if (g.mode === 'emoji') {
          const keys = h('div', { class: 'chips', style: 'margin-top:8px' });
          EMOJI_KEYS.forEach(k => keys.appendChild(h('button', { class: 'chip', onclick: () => { input.value += k; input.focus(); } }, k)));
          keys.appendChild(h('button', { class: 'chip', onclick: () => { input.value = Array.from(input.value).slice(0, -1).join(''); } }, '⌫'));
          card.appendChild(keys);
        }
        setTimeout(() => input.focus(), 50);
      }
    } else if (g.phase === 'discussion') {
      card.appendChild(h('p', { class: 'center' }, '¿Quién dio una pista rara? Usen el chat (o hablen en persona). Si la mayoría está lista, se pasa a votar.'));
      if (alive) card.appendChild(h('div', { class: 'center' }, h('button', { class: 'btn big ' + (myP.ready ? 'ghost' : 'gold'), onclick: () => socket.emit('ready') }, myP.ready ? `✔ Esperando (${readyCount}/${Math.ceil(relevant.length * 0.66)})` : `🗳️ Listo para votar (${readyCount}/${Math.ceil(relevant.length * 0.66)})`)));
    } else if (g.phase === 'voting' || g.phase === 'revote') {
      if (g.phase === 'revote') card.appendChild(h('p', { class: 'center' }, '⚖️ Hubo empate. Volvé a votar solo entre los empatados.'));
      if (!alive) card.appendChild(h('p', { class: 'center muted' }, '💀 Estás eliminado. Mirá y sufrí.'));
      const grid = h('div', { class: 'vote-grid' });
      g.voteOptions.forEach(opt => {
        const isSkip = opt === 'skip';
        const p = isSkip ? { name: 'Saltar', avatar: '⏭️', color: '#64748b' } : pobj(opt);
        const voted = !isSkip && g.voters.includes(opt);
        grid.appendChild(h('button', {
          class: 'vote-btn' + (g.myVote === opt ? ' sel' : ''), disabled: !alive || opt === S.me,
          onclick: () => { socket.emit('vote', opt); sound.play('vote'); FX.vibrate(40); }
        }, avatar(p, 'lg'), h('b', null, p.name + (opt === S.me ? ' (vos)' : '')), voted ? h('span', { class: 'voted-tag' }, '✔ ya votó') : null));
      });
      card.appendChild(grid);
      card.appendChild(h('p', { class: 'center muted small' }, `Votaron ${g.voters.length} de ${S.room.players.filter(p => p.alive && p.connected).length}`));
    } else if (g.phase === 'result') {
      card.appendChild(resultView(g.result));
    } else if (g.phase === 'lastchance') {
      const lp = pobj(g.lastChanceCid);
      if (g.lastChanceCid === S.me) {
        card.appendChild(h('p', { class: 'center' }, h('b', null, '¡Te descubrieron! Pero si adivinás la palabra, ganás igual 😈')));
        card.appendChild(guessForm('Escribí la palabra secreta:'));
      } else {
        card.appendChild(h('div', { class: 'result-big' }, avatar(lp, 'lg'), h('div', { class: 'verdict bad' }, `${lp.name} era impostor…`), h('p', null, '…y tiene una última chance de adivinar la palabra. 😰')));
      }
    } else if (g.phase === 'over') {
      card.appendChild(overView(g));
    }

    // ---- Pistas
    renderClues($('clue-list'), g.clues, (cid) => pobj(cid));
    const strip = $('order-strip'); strip.innerHTML = '';
    if (['clues'].includes(g.phase)) {
      g.order.forEach((cid, i) => {
        const p = pobj(cid);
        const done = g.clues.some(c => c.round === g.round && c.cid === cid);
        strip.appendChild(h('span', { class: 'av' + (cid === g.turnCid ? ' now' : '') + (done ? ' done' : ''), style: `--c:${p.color}`, title: p.name }, p.alive === false ? '💀' : p.avatar));
      });
    }

    // ---- Jugadores
    const gp = $('game-players'); gp.innerHTML = '';
    S.room.players.forEach(p => {
      const votedNow = (g.phase === 'voting' || g.phase === 'revote') && g.voters.includes(p.cid);
      gp.appendChild(h('div', { class: 'player-tile' + (p.cid === S.me ? ' me' : '') + (p.alive ? '' : ' dead') + (p.connected ? '' : ' off') },
        p.cid === S.room.adminCid ? h('span', { class: 'crown' }, '👑') : null,
        avatar(p), h('span', { class: 'name' }, p.name),
        h('span', { class: 'score' }, (p.alive ? '' : '💀 ') + (p.connected ? '' : '📵 ') + (votedNow ? '🗳️ ' : '') + (p.ready && ['reveal', 'discussion'].includes(g.phase) ? '✔ ' : '') + `⭐ ${p.score}`)));
    });
  }

  function guessForm(label) {
    const input = h('input', { type: 'text', maxlength: 40, placeholder: 'Ej: Riquelme', autocomplete: 'off' });
    const send = () => {
      const v = input.value.trim();
      if (!v) return;
      if (!confirm(`¿Seguro que la palabra es "${v}"? Si fallás, quedás eliminado.`)) return;
      socket.emit('guess', v);
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    return h('div', { style: 'margin-top:10px' }, h('div', { class: 'small muted' }, label), h('div', { class: 'row', style: 'margin-top:6px' }, h('div', { class: 'grow' }, input), h('button', { class: 'btn danger', onclick: send }, '🎯 Adivinar')));
  }

  function renderClues(box, clues, getP) {
    box.innerHTML = '';
    if (!clues.length) { box.appendChild(h('p', { class: 'muted small' }, 'Todavía no hay pistas.')); return; }
    let lastRound = null;
    clues.forEach(c => {
      if (c.round !== lastRound) { lastRound = c.round; box.appendChild(h('div', { class: 'rnd muted small' }, `— Ronda ${c.round} —`)); }
      const p = Object.assign({}, getP(c.cid) || {}, { name: c.name, avatar: c.avatar });
      box.appendChild(h('div', { class: 'clue-item' }, avatar(p), h('b', null, c.name), c.clue ? h('span', { class: 'clue' }, `"${c.clue}"`) : h('span', { class: 'clue none' }, '⏰ no dio pista')));
    });
  }

  function tallyView(tally) {
    const box = h('div', { class: 'tally' });
    const max = Math.max(1, ...tally.map(t => t.votes));
    tally.forEach(t => box.appendChild(h('div', { class: 'tally-row' }, h('span', null, t.name), h('div', { class: 'tally-bar', style: `width:${(t.votes / max) * 100}%` }), h('b', null, t.votes))));
    return box;
  }

  function resultView(r) {
    const box = h('div', { class: 'result-big' });
    if (!r) return box;
    if (r.type === 'expelled') {
      box.appendChild(avatar(pobj(r.cid), 'lg'));
      box.appendChild(h('div', null, h('b', null, r.name), ' fue expulsado/a'));
      box.appendChild(h('div', { class: 'verdict ' + (r.wasImpostor ? 'good' : 'bad') }, h('span', { class: 'stamp' }, r.wasImpostor ? '😈 ERA IMPOSTOR' : '😇 ERA INOCENTE')));
      if (r.word) box.appendChild(h('p', null, `Tenía la palabra: "${r.word}"`));
    } else if (r.type === 'skip') {
      box.appendChild(h('div', { class: 'verdict' }, '⏭️ Se saltó la votación'));
    } else if (r.type === 'tie') {
      box.appendChild(h('div', { class: 'verdict' }, '⚖️ Empate otra vez: nadie se va'));
    } else {
      box.appendChild(h('div', { class: 'verdict' }, '🤷 Nadie votó'));
    }
    if (r.tally && r.tally.length) box.appendChild(tallyView(r.tally));
    return box;
  }

  function overView(g) {
    const o = g.over;
    const myImp = !!o.youWereImpostor;
    const won = o.winner === 'players' ? !myImp : o.winner === 'impostor' ? myImp : false;
    const box = h('div', { class: 'over-box' });
    box.appendChild(h('div', { class: 'trophy' }, o.winner === 'chaos' ? '🌀' : won ? '🏆' : '💔'));
    box.appendChild(h('h2', null, o.winner === 'players' ? '¡GANARON LOS JUGADORES!' : o.winner === 'impostor' ? '¡GANARON LOS IMPOSTORES!' : '¡GANÓ EL CAOS!'));
    box.appendChild(h('p', null, o.message));
    box.appendChild(h('div', { class: 'muted small' }, 'La palabra era'));
    box.appendChild(h('div', { class: 'word-reveal' }, o.word));
    box.appendChild(h('div', { class: 'pill' }, o.category));
    if (o.decoy) box.appendChild(h('p', null, `🎭 El infiltrado tenía: "${o.decoy}"`));
    box.appendChild(h('p', null, o.impostors.length ? h('span', null, '😈 Impostor(es): ', o.impostors.map(i => i.avatar + ' ' + i.name).join(', ')) : '🌀 No había ningún impostor'));
    const sb = h('div', { class: 'scoreboard' });
    S.room.players.slice().sort((a, b) => b.score - a.score).forEach((p, i) => sb.appendChild(h('div', { class: 'score-row' + (i === 0 ? ' first' : '') }, h('b', null, i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`), avatar(p), h('span', null, p.name), h('span', { class: 'pts' }, p.score))));
    box.appendChild(h('h3', { style: 'margin-top:16px' }, '🏅 Tabla de puntos'));
    box.appendChild(sb);
    const btns = h('div', { class: 'row', style: 'justify-content:center;margin-top:14px' });
    if (isAdmin()) {
      btns.appendChild(h('button', { class: 'btn primary big', onclick: () => socket.emit('start game') }, '🔁 Revancha'));
      btns.appendChild(h('button', { class: 'btn', onclick: () => socket.emit('back to lobby') }, '⚙️ Volver al lobby'));
    } else btns.appendChild(h('p', { class: 'muted' }, `Esperando a ${pname(S.room.adminCid)} para la revancha…`));
    btns.appendChild(h('button', { class: 'btn ghost', onclick: () => socket.emit('leave room') }, '🚪 Salir'));
    box.appendChild(btns);
    return box;
  }

  // ------------------------------------------------------------ EFECTOS SEGÚN CAMBIOS DE ESTADO
  function triggerFx() {
    const g = S.game;
    const pg = prev && prev.game;
    if (!g) return;
    const phaseChanged = !pg || pg.phase !== g.phase || pg.round !== g.round;
    if (phaseChanged) {
      if (g.phase === 'reveal') { FX.banner('¡A JUGAR!', D.MODES[g.mode].emoji + ' ' + D.MODES[g.mode].name); sound.play('whistle'); }
      if (g.phase === 'discussion') { FX.banner('💬 ¡DEBATE!'); sound.play('whistle'); }
      if (g.phase === 'voting') { FX.banner('🗳️ ¡A VOTAR!'); sound.play('vote'); FX.vibrate(80); }
      if (g.phase === 'revote') { FX.banner('⚖️ ¡EMPATE!', 'Desempate'); sound.play('vote'); }
      if (g.phase === 'result' && g.result) {
        if (g.result.type === 'expelled') {
          if (g.result.wasImpostor) { FX.particles.burst({ count: 120 }); sound.play('crowd'); }
          else { FX.flashRed(); FX.shake(); sound.play('lose'); }
          if (g.result.cid === S.me) FX.banner('🟥 ¡AFUERA!', 'Te expulsaron');
        }
      }
      if (g.phase === 'lastchance') { FX.banner('🎯 ÚLTIMA CHANCE'); sound.play('impostor'); }
      if (g.phase === 'over' && g.over) {
        sound.play('whistle3');
        const o = g.over;
        const myName = (me() || {}).name;
        const myImp = !!o.youWereImpostor;
        const won = o.winner === 'players' ? !myImp : o.winner === 'impostor' ? myImp : false;
        setTimeout(() => {
          if (o.winner === 'chaos') { FX.banner('🌀 CAOS'); FX.celebrate('chaos'); }
          else if (won) { FX.banner('🏆 ¡GANASTE!'); FX.celebrate(myImp ? 'impostor' : 'win'); }
          else { FX.banner('💔 PERDISTE'); FX.celebrate(o.winner === 'impostor' ? 'impostor' : 'lose'); }
        }, 600);
        const key = S.room.id + '|' + o.word + '|' + g.round + '|' + o.message;
        if (!recordedGames.has(key)) {
          recordedGames.add(key);
          recordGame({ online: true, mode: g.mode, wasImpostor: myImp, won: o.winner === 'chaos' ? false : won, guessed: o.guessedBy === myName, detective: g.role.detective });
        }
      }
    }
    if (g.phase === 'clues' && (!pg || pg.turnCid !== g.turnCid || phaseChanged) && g.turnCid === S.me) {
      FX.banner('👉 ¡TU TURNO!', 'Dá tu pista'); sound.play('turn'); FX.vibrate([100, 50, 100]);
    }
  }

  // ------------------------------------------------------------ ARRANQUE
  window.APP = { go, h, avatar, profile: () => profile, recordGame, settingsEditor, renderClues, tallyView, screenHooks, AVATARS, COLORS, EMOJI_KEYS };

  const params = new URLSearchParams(location.search);
  const roomParam = (params.get('room') || '').toUpperCase().trim();
  renderProfileChip();
  connect();
  if (!profile.name) {
    if (roomParam) pendingRoom = roomParam;
    go('profile');
    if (roomParam) FX.toast(`Elegí tu nombre para entrar a la sala ${roomParam} 🎟️`, 'info', 5000);
  } else {
    go('home');
    if (roomParam) { go('online'); joinWhenReady(roomParam); }
  }
})();
