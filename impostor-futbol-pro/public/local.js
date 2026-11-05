/* =========================================================================
   MODO LOCAL — Basado en el Impostor Fútbol original (Palabras-Impostor-Futbol):
   cantidad de jugadores e impostores con flechas, nombres, tema de la palabra,
   rondas especiales y "el impostor sabe que es impostor". Un solo celular.
   ========================================================================= */
(function () {
  'use strict';
  const D = window.IMPOSTOR_DATA;
  const { store, sound } = FX;
  const { h, avatar, go, screenHooks } = window.APP;
  const $ = (id) => document.getElementById(id);
  const PALETTE = window.APP.COLORS;
  const AV = window.APP.AVATARS;
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 34;

  // ------------------------------------------------------------ ESTADO DE CONFIGURACIÓN
  const saved = store.get('local_cfg', {});
  const cfg = Object.assign({
    playerCount: 3,
    impostorCount: 1,
    names: ['Jugador 1', 'Jugador 2', 'Jugador 3'],
    categories: D.CATEGORIES.filter(c => c.group !== 'colegio').map(c => c.id),
    specialRounds: false,
    impostorKnows: true,
    impostorHint: false,
    discussTime: 120
  }, saved);
  cfg.categories = (cfg.categories || []).filter(id => D.BY_ID[id]);
  if (!cfg.categories.length) cfg.categories = D.CATEGORIES.map(c => c.id);
  const save = () => store.set('local_cfg', cfg);

  let G = null;
  let timerInt = null;

  function fitNames() {
    while (cfg.names.length < cfg.playerCount) cfg.names.push(`Jugador ${cfg.names.length + 1}`);
    cfg.names = cfg.names.slice(0, cfg.playerCount);
  }
  function fitImpostors() {
    if (cfg.impostorCount >= cfg.playerCount) cfg.impostorCount = cfg.playerCount - 1;
    if (cfg.impostorCount < 1) cfg.impostorCount = 1;
  }

  // ------------------------------------------------------------ PANTALLA DE CONFIGURACIÓN
  function renderNames() {
    const box = $('local-players'); box.innerHTML = '';
    cfg.names.forEach((n, i) => {
      const inp = h('input', { type: 'text', maxlength: 16, value: n, placeholder: `Jugador ${i + 1}` });
      inp.addEventListener('input', () => { cfg.names[i] = inp.value.trim() || `Jugador ${i + 1}`; save(); });
      box.appendChild(h('div', { class: 'local-player' }, h('span', { class: 'av', style: `--c:${PALETTE[i % PALETTE.length]}` }, AV[i % AV.length]), h('div', { style: 'flex:1' }, inp)));
    });
  }

  function renderCounters() {
    fitNames(); fitImpostors();
    $('player-count-display').textContent = cfg.playerCount;
    $('impostor-count-display').textContent = cfg.impostorCount;
    renderNames();
    save();
  }

  function renderOptions() {
    const box = $('local-options'); box.innerHTML = '';
    box.appendChild(h('h3', null, '🎲 Opciones de juego'));
    [
      ['specialRounds', '✨ Habilitar Rondas Especiales', '25% de chance: todos impostores, nadie impostor, todos menos uno, o todos con palabra distinta.'],
      ['impostorKnows', '😈 El impostor sabe que es impostor', 'Si lo apagás, el impostor recibe OTRA palabra de la misma categoría y no sabe que es el impostor.'],
      ['impostorHint', '🧭 El impostor ve la categoría', 'Le mostramos al impostor de qué tema es la palabra.']
    ].forEach(([key, label, help]) => {
      const cb = h('input', { type: 'checkbox' });
      cb.checked = !!cfg[key];
      cb.addEventListener('change', () => { cfg[key] = cb.checked; save(); sound.play('click'); });
      box.appendChild(h('label', { class: 'switch' }, h('span', null, label, h('div', { class: 'muted small' }, help)), cb));
    });
    const out = h('output', null, cfg.discussTime ? cfg.discussTime + 's' : 'Sin reloj');
    const input = h('input', { type: 'range', min: 0, max: 300, step: 15, value: cfg.discussTime });
    input.addEventListener('input', () => { cfg.discussTime = Number(input.value); out.textContent = cfg.discussTime ? cfg.discussTime + 's' : 'Sin reloj'; save(); });
    box.appendChild(h('div', { class: 'slider-row', style: 'margin-top:10px' }, h('span', null, '⏱️ Reloj para discutir'), out, input));
  }

  function renderCategories() {
    window.APP.settingsEditor($('local-settings'), { categories: cfg.categories }, true, (patch) => {
      sound.play('click');
      if (patch.categories) cfg.categories = patch.categories;
      save();
      renderCategories();
    }, { noModes: true, sliders: [], toggles: [], title: '📚 Tema de la Palabra' });
  }

  function renderSetup() { renderCounters(); renderOptions(); renderCategories(); }
  screenHooks['local-setup'] = renderSetup;

  $('players-minus').onclick = () => {
    if (cfg.playerCount > MIN_PLAYERS) { cfg.playerCount--; sound.play('click'); renderCounters(); }
    else FX.toast('La cantidad mínima de jugadores es 3.', 'error');
  };
  $('players-plus').onclick = () => {
    if (cfg.playerCount < MAX_PLAYERS) { cfg.playerCount++; sound.play('click'); renderCounters(); }
    else FX.toast(`Límite de ${MAX_PLAYERS} jugadores alcanzado.`, 'error');
  };
  $('impostors-minus').onclick = () => {
    if (cfg.impostorCount > 1) { cfg.impostorCount--; sound.play('click'); renderCounters(); }
    else FX.toast('La cantidad mínima de impostores es 1.', 'error');
  };
  $('impostors-plus').onclick = () => {
    if (cfg.impostorCount < cfg.playerCount - 1) { cfg.impostorCount++; sound.play('click'); renderCounters(); }
    else FX.toast(`No puede haber ${cfg.playerCount} o más impostores si solo hay ${cfg.playerCount} jugadores.`, 'error');
  };
  $('toggle-names-btn').onclick = () => {
    const box = $('local-players');
    box.classList.toggle('hidden');
    $('toggle-names-btn').textContent = box.classList.contains('hidden') ? '✏️ Cambiar nombres de jugadores' : '🙈 Ocultar nombres';
  };
  $('local-start-btn').onclick = () => { if (setupGame()) { go('local-game'); FX.banner('¡A JUGAR!'); sound.play('whistle'); render(); } };
  $('local-quit-btn').onclick = () => { if (confirm('¿Terminar la partida?')) { stopTimer(); G = null; go('local-setup'); } };

  // ------------------------------------------------------------ LÓGICA (igual al original + extras)
  function pickList() {
    const cat = D.BY_ID[D.pickRandom(cfg.categories)];
    return cat;
  }
  const randomFrom = (list, except) => {
    if (list.length < 2) return list[0];
    let w;
    do { w = D.pickRandom(list); } while (w === except);
    return w;
  };

  function setupGame() {
    fitNames(); fitImpostors();
    const names = cfg.names.map((n, i) => (n || '').trim() || `Jugador ${i + 1}`);
    if (names.length < MIN_PLAYERS) { FX.toast('Debe haber al menos 3 jugadores.', 'error'); return false; }
    const n = names.length;
    const cat = pickList();
    const all = Array.from({ length: n }, (_, i) => i);
    G = {
      names, cat, idx: 0, flipped: false, phase: 'word',
      roundType: 'normal', impostors: [], wordForPlayers: '', wordForImpostor: '', personal: null,
      starter: Math.floor(Math.random() * n)
    };
    if (cfg.specialRounds && Math.random() < 0.25) {
      const t = Math.floor(Math.random() * 4);
      if (t === 0) { G.roundType = 'Todos Impostores'; G.impostors = all.slice(); G.wordForImpostor = 'IMPOSTOR'; }
      else if (t === 1) { G.roundType = 'Nadie es Impostor'; G.wordForPlayers = D.pickRandom(cat.items); }
      else if (t === 2) {
        G.roundType = 'Todos menos uno Impostor';
        const lucky = Math.floor(Math.random() * n);
        G.impostors = all.filter(i => i !== lucky);
        G.wordForPlayers = D.pickRandom(cat.items);
        G.wordForImpostor = 'IMPOSTOR';
      } else {
        G.roundType = 'Todos con palabra distinta';
        const pool = D.shuffle(cat.items);
        G.personal = all.map(i => pool[i % pool.length]);
      }
    } else {
      G.wordForPlayers = D.pickRandom(cat.items);
      G.wordForImpostor = cfg.impostorKnows ? 'IMPOSTOR' : randomFrom(cat.items, G.wordForPlayers);
      G.impostors = D.shuffle(all).slice(0, cfg.impostorCount);
    }
    return true;
  }

  function stopTimer() { clearInterval(timerInt); timerInt = null; }

  function render() {
    const st = $('local-stage');
    st.innerHTML = '';
    if (G.phase === 'word') renderWord(st);
    else renderEnd(st);
  }

  // Pantalla "Es el turno de..." con la carta
  function renderWord(st) {
    const i = G.idx;
    const isImp = G.impostors.includes(i);
    const last = i === G.names.length - 1;
    st.appendChild(h('div', { class: 'muted small center' }, `Jugador ${i + 1} de ${G.names.length} · ¡Que nadie más mire! 👀`));
    st.appendChild(h('div', { class: 'center' }, h('span', { class: 'av lg', style: `--c:${PALETTE[i % PALETTE.length]}` }, AV[i % AV.length])));
    st.appendChild(h('div', { class: 'muted center' }, 'Es el turno de'));
    st.appendChild(h('div', { class: 'turn-name' }, G.names[i]));

    let word, impostorCard = false;
    if (G.personal) word = G.personal[i];
    else if (isImp) { word = G.wordForImpostor; impostorCard = word === 'IMPOSTOR'; }
    else word = G.wordForPlayers;

    const back = impostorCard
      ? h('div', { class: 'role-face back impostor' }, h('div', { class: 'lbl' }, 'Sos el'), h('div', { class: 'word impostor-pulse' }, '😈 IMPOSTOR'),
        cfg.impostorHint ? h('div', { class: 'cat' }, `Categoría: ${G.cat.emoji} ${G.cat.name}`) : null)
      : h('div', { class: 'role-face back player' }, h('div', { class: 'lbl' }, 'Tu palabra es'), h('div', { class: 'word' }, word),
        h('div', { class: 'cat' }, `${G.cat.emoji} ${G.cat.name}`));
    const card = h('div', { class: 'role-card' + (G.flipped ? ' flipped' : '') },
      h('div', { class: 'role-face front' }, h('div', { class: 'big' }, '🃏'), h('b', null, 'MOSTRAR PALABRA'), h('div', { class: 'hold-hint' }, 'Tocá la carta')), back);
    const next = h('button', { class: 'btn ' + (last ? 'gold' : 'primary') + ' big block', disabled: !G.flipped, onclick: () => {
      sound.play('click');
      if (!last) { G.idx++; G.flipped = false; render(); }
      else { G.phase = 'end'; G.revealed = false; FX.banner('🗣️ ¡A DISCUTIR!'); sound.play('whistle3'); render(); }
    } }, last ? '🏁 Finalizar Ronda' : 'Siguiente Jugador ➜');
    st.appendChild(h('div', { class: 'role-wrap', onclick: () => {
      if (G.flipped) return;
      G.flipped = true;
      card.classList.add('flipped');
      next.disabled = false;
      if (impostorCard) { sound.play('impostor'); FX.flashRed(); FX.vibrate([150, 60, 150]); } else { sound.play('reveal'); FX.vibrate(50); }
    } }, card));
    st.appendChild(next);
  }

  // Pantalla "¡Final de la Ronda!"
  function renderEnd(st) {
    st.appendChild(h('h2', { class: 'center' }, '¡Final de la Ronda!'));
    if (!G.revealed) {
      st.appendChild(h('p', { class: 'center' }, 'Ahora es momento de discutir y votar. ¿Quién te pareció el más sospechoso?'));
      st.appendChild(h('div', { class: 'turn-banner' }, '🎤 Empieza a dar pistas: ', h('b', null, G.names[G.starter]), ' (y sigue la ronda en orden)'));
      if (cfg.discussTime) {
        const t = h('div', { class: 'big-timer' }, fmt(cfg.discussTime));
        const startBtn = h('button', { class: 'btn sm', onclick: () => {
          startBtn.remove();
          const endsAt = Date.now() + cfg.discussTime * 1000;
          let lastSec = null;
          stopTimer();
          timerInt = setInterval(() => {
            const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
            t.textContent = fmt(left);
            t.classList.toggle('warn', left <= 10);
            if (left <= 5 && left > 0 && lastSec !== left) { lastSec = left; sound.play('tick'); }
            if (left <= 0) { stopTimer(); sound.play('whistle3'); FX.banner('⏰ ¡TIEMPO!', 'A votar'); }
          }, 250);
        } }, '▶ Iniciar reloj');
        st.appendChild(t);
        st.appendChild(h('div', { class: 'center' }, startBtn));
      }
      st.appendChild(h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'btn danger big', onclick: reveal }, '🕵️ Revelar Impostores')));
    } else {
      const box = h('div', { class: 'over-box' });
      if (G.roundType !== 'normal') {
        let txt = `✨ ¡Ronda Especial: ${G.roundType}!`;
        if (G.roundType === 'Nadie es Impostor') txt += ' Todos tenían la palabra.';
        if (G.roundType === 'Todos con palabra distinta') txt += ' Cada uno vio algo diferente.';
        box.appendChild(h('p', { style: 'font-size:1.2rem;font-weight:700;color:var(--accent2)' }, txt));
      }
      if (G.impostors.length) {
        box.appendChild(h('div', { class: 'trophy' }, '😈'));
        box.appendChild(h('p', null, G.impostors.length > 1 ? 'Los impostores eran:' : 'El impostor era:'));
        const ul = h('ul', { class: 'impostor-list' });
        G.impostors.forEach((i, k) => { const li = h('li', null, G.names[i]); li.style.animationDelay = (k * 150) + 'ms'; ul.appendChild(li); });
        box.appendChild(ul);
      } else {
        box.appendChild(h('div', { class: 'trophy' }, '😇'));
        box.appendChild(h('p', { style: 'font-size:1.3rem;font-weight:700' }, '¡No había impostores esta ronda!'));
      }
      if (!G.personal) {
        box.appendChild(h('div', { class: 'muted small' }, 'La palabra era'));
        box.appendChild(h('div', { class: 'word-reveal' }, G.wordForPlayers || '—'));
        if (!cfg.impostorKnows && G.roundType === 'normal') box.appendChild(h('p', null, `🎭 El impostor tenía: "${G.wordForImpostor}"`));
      } else {
        const ul = h('div', { class: 'scoreboard' });
        G.names.forEach((n, i) => ul.appendChild(h('div', { class: 'score-row' }, h('b', null, n), h('span', { style: 'margin-left:auto' }, G.personal[i]))));
        box.appendChild(ul);
      }
      box.appendChild(h('div', { class: 'pill', style: 'margin-top:8px' }, `${G.cat.emoji} ${G.cat.name}`));
      st.appendChild(box);
    }
    st.appendChild(h('div', { class: 'row', style: 'justify-content:center;margin-top:16px' },
      h('button', { class: 'btn primary big', onclick: () => { stopTimer(); setupGame(); FX.banner('🔁 ¡OTRA!'); sound.play('whistle'); render(); } }, '🔁 Jugar de Nuevo'),
      h('button', { class: 'btn', onclick: () => { stopTimer(); go('local-setup'); } }, '⚙️ Cambiar Ajustes')));
  }

  function reveal() {
    stopTimer();
    const st = $('local-stage');
    st.innerHTML = '';
    st.appendChild(h('div', { class: 'result-big' }, h('h2', null, 'Y los impostores eran…'), h('div', { class: 'big-timer', style: 'font-size:5rem' }, '🥁')));
    sound.play('reveal');
    setTimeout(() => {
      G.revealed = true;
      render();
      if (G.impostors.length) { FX.celebrate('impostor'); FX.banner('😈 ¡REVELADO!'); }
      else { FX.celebrate('win'); FX.banner('😇 ¡NADIE!'); }
      window.APP.recordGame({ online: false, mode: 'local', wasImpostor: false, won: null });
    }, 1600);
  }

  function fmt(sec) { return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
})();
