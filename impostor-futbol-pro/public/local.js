/* =========================================================================
   MODO LOCAL — Un solo celular, se pasa de mano en mano. Funciona sin internet.
   ========================================================================= */
(function () {
  'use strict';
  const D = window.IMPOSTOR_DATA;
  const { store, sound } = FX;
  const { h, avatar, go, screenHooks } = window.APP;
  const $ = (id) => document.getElementById(id);

  const LOCAL_MODES = ['clasico', 'doble', 'infiltrado', 'relampago', 'caos', 'ciego', 'detective'];
  const PALETTE = window.APP.COLORS;
  const AV = window.APP.AVATARS;

  let names = store.get('local_players', null);
  if (!names || names.length < 3) {
    const me = window.APP.profile().name;
    names = [me || 'Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'];
  }
  let settings = Object.assign({
    mode: 'clasico', categories: D.CATEGORIES.map(c => c.id), discussTime: 90, maxRounds: 3, impostorHint: true, impostorGuess: true
  }, store.get('local_settings', {}));
  let scores = {};
  let G = null;
  let timerInt = null;

  function saveSetup() { store.set('local_players', names); store.set('local_settings', settings); }

  // ------------------------------------------------------------ CONFIGURACIÓN
  function renderSetup() {
    const box = $('local-players'); box.innerHTML = '';
    names.forEach((n, i) => {
      const inp = h('input', { type: 'text', maxlength: 16, value: n, placeholder: `Jugador ${i + 1}` });
      inp.addEventListener('input', () => { names[i] = inp.value; saveSetup(); });
      box.appendChild(h('div', { class: 'local-player' },
        h('span', { class: 'av', style: `--c:${PALETTE[i % PALETTE.length]}` }, AV[i % AV.length]),
        h('div', { class: 'grow', style: 'flex:1' }, inp),
        h('button', { class: 'btn sm ghost', title: 'Quitar', disabled: names.length <= 3, onclick: () => { names.splice(i, 1); saveSetup(); renderSetup(); } }, '✖')));
    });
    const st = $('local-settings');
    window.APP.settingsEditor(st, settings, true, (patch) => {
      sound.play('click');
      Object.assign(settings, patch);
      if (patch.mode === 'relampago') settings.discussTime = Math.min(settings.discussTime, 45);
      saveSetup(); renderSetup();
    }, {
      sliders: [['discussTime', '💬 Tiempo de discusión', 15, 300, 15, 's'], ['maxRounds', '🔁 Rondas máximas', 1, 6, 1, '']],
      toggles: [['impostorHint', '🧭 El impostor ve la categoría'], ['impostorGuess', '🎯 El impostor puede adivinar la palabra']]
    });
    // Ocultar "Solo emojis" en local (las pistas son habladas)
    st.querySelectorAll('.mode-card').forEach((b, idx) => { if (Object.keys(D.MODES)[idx] === 'emoji') b.classList.add('hidden'); });
  }
  screenHooks['local-setup'] = renderSetup;

  $('local-add-btn').onclick = () => {
    if (names.length >= 20) return FX.toast('Máximo 20 jugadores', 'error');
    names.push(`Jugador ${names.length + 1}`); saveSetup(); renderSetup(); sound.play('pop');
    const inputs = $('local-players').querySelectorAll('input'); inputs[inputs.length - 1].select();
  };
  $('local-shuffle-btn').onclick = () => { names = D.shuffle(names); saveSetup(); renderSetup(); sound.play('pop'); };
  $('local-start-btn').onclick = startLocal;
  $('local-quit-btn').onclick = () => { if (confirm('¿Terminar la partida local?')) { stopTimer(); G = null; go('local-setup'); } };

  // ------------------------------------------------------------ MOTOR LOCAL
  function startLocal() {
    const clean = names.map(n => n.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (new Set(clean.map(n => n.toLowerCase())).size !== clean.length) return FX.toast('Hay nombres repetidos 🤔', 'error');
    if (!LOCAL_MODES.includes(settings.mode)) settings.mode = 'clasico';
    const min = D.MODES[settings.mode].minPlayers;
    if (clean.length < min) return FX.toast(`${D.MODES[settings.mode].name} necesita al menos ${min} jugadores`, 'error');
    names = clean; saveSetup();
    const n = clean.length;
    const pick = D.pickWord(settings.categories);
    let numImp = settings.mode === 'doble' ? 2 : 1;
    if (settings.mode === 'caos') numImp = Math.min(Math.max(1, Math.floor((n - 1) / 2)), D.pickRandom([0, 1, 1, 1, 2, 2, 3]));
    const idx = D.shuffle(clean.map((_, i) => i));
    const impostors = idx.slice(0, numImp);
    const civ = idx.slice(numImp);
    const fast = settings.mode === 'relampago';
    G = {
      mode: settings.mode,
      players: clean.map((name, i) => ({ name, i, alive: true, avatar: AV[i % AV.length], color: PALETTE[i % PALETTE.length] })),
      impostors,
      detective: settings.mode === 'detective' ? D.pickRandom(civ) : null,
      word: pick.word, decoy: pick.decoy, cat: pick,
      hint: settings.mode === 'ciego' ? false : settings.impostorHint,
      canGuess: settings.mode === 'infiltrado' ? false : settings.impostorGuess,
      discussTime: fast ? Math.min(45, settings.discussTime) : settings.discussTime,
      maxRounds: fast ? Math.min(2, settings.maxRounds) : settings.maxRounds,
      round: 1, phase: 'pass', revealIdx: 0, flipped: false, startIdx: Math.floor(Math.random() * n), guessed: [], log: []
    };
    clean.forEach(nm => { if (scores[nm] == null) scores[nm] = 0; });
    go('local-game');
    FX.banner('¡A JUGAR!', D.MODES[G.mode].emoji + ' ' + D.MODES[G.mode].name);
    sound.play('whistle');
    render();
  }

  const isImp = (i) => G.impostors.includes(i);
  const alive = () => G.players.filter(p => p.alive);

  function stopTimer() { clearInterval(timerInt); timerInt = null; }

  function render() {
    const st = $('local-stage');
    st.innerHTML = '';
    const m = D.MODES[G.mode];
    st.appendChild(h('div', { class: 'muted small center' }, `${m.emoji} ${m.name} · Ronda ${G.round}/${G.maxRounds} · ${G.players.length} jugadores · Impostores: ${G.mode === 'caos' && G.phase !== 'over' ? '?' : G.impostors.length}`));
    const fn = PHASE_RENDER[G.phase];
    if (fn) fn(st);
  }

  const PHASE_RENDER = {
    // Pasar el celular
    pass(st) {
      const p = G.players[G.revealIdx];
      st.appendChild(h('div', { class: 'pass-screen' },
        h('div', { class: 'phone' }, '📱'),
        h('h2', null, `Pasale el celu a`),
        h('div', { style: 'margin:10px 0' }, avatar(p, 'lg')),
        h('h2', { style: 'color:var(--accent2);font-size:2.6rem' }, p.name),
        h('p', { class: 'muted' }, `(${G.revealIdx + 1} de ${G.players.length}) — que nadie más mire 👀`),
        h('button', { class: 'btn primary big pulse', onclick: () => { G.phase = 'card'; G.flipped = false; sound.play('click'); render(); } }, `Soy ${p.name}, ver mi carta`)));
    },
    // Ver la carta
    card(st) {
      const i = G.revealIdx;
      const p = G.players[i];
      const imp = isImp(i) && G.mode !== 'infiltrado';
      const word = isImp(i) && G.mode === 'infiltrado' ? G.decoy : G.word;
      const mates = G.impostors.filter(x => x !== i).map(x => G.players[x].name);
      const back = imp
        ? h('div', { class: 'role-face back impostor' }, h('div', { class: 'lbl' }, `${p.name}, sos el`), h('div', { class: 'word' }, '😈 IMPOSTOR'),
          h('div', { class: 'cat' }, G.hint ? `Categoría: ${G.cat.categoryEmoji} ${G.cat.categoryName}` : '🙈 Ni la categoría sabés'),
          mates.length ? h('div', { class: 'small', style: 'margin-top:6px' }, `🤝 Compañero: ${mates.join(', ')}`) : null)
        : h('div', { class: 'role-face back player' }, h('div', { class: 'lbl' }, G.detective === i ? '🔎 Sos el DETECTIVE (tu voto vale x2)' : 'La palabra secreta es'), h('div', { class: 'word' }, word),
          h('div', { class: 'cat' }, `${G.cat.categoryEmoji} ${G.cat.categoryName}`));
      const card = h('div', { class: 'role-card' + (G.flipped ? ' flipped' : '') }, h('div', { class: 'role-face front' }, h('div', { class: 'big' }, '🃏'), h('b', null, 'TOCÁ PARA VER')), back);
      st.appendChild(h('div', { class: 'role-wrap', style: 'margin-top:16px', onclick: () => {
        G.flipped = !G.flipped; card.classList.toggle('flipped', G.flipped);
        if (G.flipped) { if (imp) { sound.play('impostor'); FX.vibrate([150, 60, 150]); } else { sound.play('reveal'); FX.vibrate(50); } }
        btn.disabled = false;
      } }, card));
      const btn = h('button', { class: 'btn primary big block', disabled: !G.flipped, onclick: () => {
        sound.play('click');
        G.revealIdx++;
        if (G.revealIdx >= G.players.length) { G.phase = 'clues'; FX.banner('🗣️ ¡PISTAS!'); sound.play('whistle'); }
        else G.phase = 'pass';
        render();
      } }, 'Listo, ocultar y pasar ➜');
      st.appendChild(btn);
      st.appendChild(h('p', { class: 'center muted small' }, 'Memorizá y tocá "Listo" antes de pasar el celular.'));
    },
    // Ronda de pistas (habladas)
    clues(st) {
      const al = alive();
      const off = (G.startIdx + G.round - 1) % al.length;
      const order = al.slice(off).concat(al.slice(0, off));
      st.appendChild(h('h2', { class: 'center' }, '🗣️ Ronda de pistas'));
      st.appendChild(h('p', { class: 'center' }, 'En este orden, cada uno dice en voz alta UNA o DOS palabras relacionadas con su carta.'));
      const list = h('div', { class: 'clue-list' });
      order.forEach((p, k) => list.appendChild(h('div', { class: 'clue-item' }, h('b', null, `${k + 1}.`), avatar(p), h('b', null, p.name), k === 0 ? h('span', { class: 'clue' }, '🎤 Empieza') : null)));
      st.appendChild(list);
      st.appendChild(h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'btn primary big', onclick: () => { G.phase = 'discuss'; G.endsAt = Date.now() + G.discussTime * 1000; sound.play('whistle'); FX.banner('💬 ¡DEBATE!'); render(); } }, 'Ya dimos las pistas → Discusión')));
      guessButton(st);
    },
    // Discusión con temporizador
    discuss(st) {
      st.appendChild(h('h2', { class: 'center' }, '💬 Discusión'));
      const t = h('div', { class: 'big-timer' }, '--');
      st.appendChild(t);
      st.appendChild(h('p', { class: 'center' }, '¿Quién dijo algo raro? ¡Acusen, defiéndanse!'));
      st.appendChild(h('div', { class: 'row', style: 'justify-content:center' },
        h('button', { class: 'btn gold big', onclick: toVote }, '🗳️ Pasar a votar'),
        h('button', { class: 'btn ghost', onclick: () => { G.endsAt += 30000; sound.play('click'); } }, '+30s')));
      guessButton(st);
      stopTimer();
      let lastSec = null;
      const tick = () => {
        const left = Math.max(0, Math.ceil((G.endsAt - Date.now()) / 1000));
        const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
        t.textContent = `${mm}:${ss}`;
        t.classList.toggle('warn', left <= 10);
        if (left <= 5 && left > 0 && lastSec !== left) { lastSec = left; sound.play('tick'); }
        if (left <= 0) { stopTimer(); sound.play('whistle3'); toVote(); }
      };
      tick();
      timerInt = setInterval(tick, 250);
    },
    vote(st) {
      st.appendChild(h('h2', { class: 'center' }, '🗳️ Votación'));
      st.appendChild(h('p', { class: 'center' }, 'Voten a mano alzada (a la cuenta de 3 señalen). ¿A quién expulsan?'));
      if (G.detective != null && G.players[G.detective].alive) st.appendChild(h('p', { class: 'center small muted' }, '🔎 Hay un Detective: su voto vale doble. Si quiere, puede revelarse.'));
      const grid = h('div', { class: 'vote-grid' });
      alive().forEach(p => grid.appendChild(h('button', { class: 'vote-btn', onclick: () => { if (confirm(`¿Expulsar a ${p.name}?`)) expel(p.i); } }, avatar(p, 'lg'), h('b', null, p.name))));
      grid.appendChild(h('button', { class: 'vote-btn', onclick: () => expel(null) }, h('span', { class: 'av lg', style: '--c:#64748b' }, '⏭️'), h('b', null, 'Saltar / Empate')));
      st.appendChild(grid);
    },
    suspense(st) {
      const p = G.players[G.expelled];
      st.appendChild(h('div', { class: 'result-big' }, avatar(p, 'lg'), h('h2', null, `${p.name} fue expulsado/a…`), h('div', { class: 'big-timer', style: 'font-size:4rem' }, '🥁'), h('p', { class: 'muted' }, '¿Era el impostor?')));
    },
    result(st) {
      const r = G.result;
      const box = h('div', { class: 'result-big' });
      if (r.type === 'skip') box.appendChild(h('div', { class: 'verdict' }, '⏭️ Nadie fue expulsado'));
      else {
        const p = G.players[r.i];
        box.appendChild(avatar(p, 'lg'));
        box.appendChild(h('div', null, h('b', null, p.name), ' fue expulsado/a'));
        box.appendChild(h('div', { class: 'verdict ' + (r.wasImp ? 'good' : 'bad') }, h('span', { class: 'stamp' }, r.wasImp ? '😈 ERA IMPOSTOR' : '😇 ERA INOCENTE')));
        if (r.wasImp && G.mode === 'infiltrado') box.appendChild(h('p', null, `Tenía la palabra: "${G.decoy}"`));
      }
      st.appendChild(box);
      if (r.type !== 'skip' && r.wasImp && G.canGuess && !G.guessed.includes(r.i)) {
        st.appendChild(h('p', { class: 'center' }, h('b', null, `${G.players[r.i].name}, tenés una última chance: si adivinás la palabra, ganás igual 😈`)));
        st.appendChild(guessInput(r.i, true));
        st.appendChild(h('div', { class: 'center', style: 'margin-top:8px' }, h('button', { class: 'btn ghost', onclick: () => { G.guessed.push(r.i); afterResult(); } }, 'No sé, me rindo 🏳️')));
      } else {
        st.appendChild(h('div', { class: 'center', style: 'margin-top:14px' }, h('button', { class: 'btn primary big', onclick: afterResult }, 'Continuar ➜')));
      }
    },
    guess(st) {
      st.appendChild(h('h2', { class: 'center' }, '🎯 El impostor quiere adivinar'));
      st.appendChild(h('p', { class: 'center' }, '¿Quién se la juega? (Si no sos impostor, todos se van a enterar 😅)'));
      const grid = h('div', { class: 'vote-grid' });
      alive().forEach(p => grid.appendChild(h('button', { class: 'vote-btn', onclick: () => { G.guesser = p.i; G.phase = 'guessInput'; render(); } }, avatar(p, 'lg'), h('b', null, p.name))));
      st.appendChild(grid);
      st.appendChild(h('div', { class: 'center', style: 'margin-top:10px' }, h('button', { class: 'btn ghost', onclick: () => { G.phase = G.backPhase; render(); } }, '← Volver')));
    },
    guessInput(st) {
      const p = G.players[G.guesser];
      st.appendChild(h('h2', { class: 'center' }, `🎯 ${p.name}, escribí la palabra`));
      if (!isImp(G.guesser) || G.mode === 'infiltrado') {
        st.appendChild(h('p', { class: 'center' }, '😇 ¡Pero vos no sos impostor! Volvé al juego.'));
        st.appendChild(h('div', { class: 'center' }, h('button', { class: 'btn', onclick: () => { G.phase = G.backPhase; render(); } }, '← Volver')));
        return;
      }
      if (G.guessed.includes(G.guesser)) {
        st.appendChild(h('p', { class: 'center' }, 'Ya usaste tu intento.'));
        st.appendChild(h('div', { class: 'center' }, h('button', { class: 'btn', onclick: () => { G.phase = G.backPhase; render(); } }, '← Volver')));
        return;
      }
      st.appendChild(guessInput(G.guesser, false));
    },
    over(st) {
      const o = G.over;
      const box = h('div', { class: 'over-box' });
      box.appendChild(h('div', { class: 'trophy' }, o.winner === 'chaos' ? '🌀' : o.winner === 'players' ? '🏆' : '😈'));
      box.appendChild(h('h2', null, o.winner === 'players' ? '¡GANARON LOS JUGADORES!' : o.winner === 'impostor' ? '¡GANARON LOS IMPOSTORES!' : '¡GANÓ EL CAOS!'));
      box.appendChild(h('p', null, o.message));
      box.appendChild(h('div', { class: 'muted small' }, 'La palabra era'));
      box.appendChild(h('div', { class: 'word-reveal' }, G.word));
      box.appendChild(h('div', { class: 'pill' }, `${G.cat.categoryEmoji} ${G.cat.categoryName}`));
      if (G.mode === 'infiltrado') box.appendChild(h('p', null, `🎭 El infiltrado tenía: "${G.decoy}"`));
      box.appendChild(h('p', null, G.impostors.length ? '😈 Impostor(es): ' + G.impostors.map(i => G.players[i].name).join(', ') : '🌀 No había ningún impostor'));
      if (G.detective != null) box.appendChild(h('p', { class: 'small muted' }, `🔎 El detective era ${G.players[G.detective].name}`));
      const sb = h('div', { class: 'scoreboard' });
      G.players.slice().sort((a, b) => scores[b.name] - scores[a.name]).forEach((p, k) => sb.appendChild(h('div', { class: 'score-row' + (k === 0 ? ' first' : '') }, h('b', null, k === 0 ? '🥇' : k === 1 ? '🥈' : k === 2 ? '🥉' : `${k + 1}.`), avatar(p), h('span', null, p.name), h('span', { class: 'pts' }, scores[p.name]))));
      box.appendChild(h('h3', { style: 'margin-top:14px' }, '🏅 Puntos de la sesión'));
      box.appendChild(sb);
      box.appendChild(h('div', { class: 'row', style: 'justify-content:center;margin-top:14px' },
        h('button', { class: 'btn primary big', onclick: startLocal }, '🔁 Otra partida'),
        h('button', { class: 'btn', onclick: () => go('local-setup') }, '⚙️ Configurar'),
        h('button', { class: 'btn ghost', onclick: () => { scores = {}; FX.toast('Puntos reiniciados', 'ok'); render(); } }, '♻️ Reiniciar puntos')));
      st.appendChild(box);
    }
  };

  function guessButton(st) {
    if (!G.canGuess || G.impostors.length === 0 && G.mode !== 'caos') return;
    st.appendChild(h('div', { class: 'center', style: 'margin-top:12px' }, h('button', { class: 'btn sm danger', onclick: () => { stopTimer(); G.backPhase = G.phase === 'discuss' ? 'discuss' : G.phase; if (G.backPhase === 'discuss') G.remaining = G.endsAt - Date.now(); G.phase = 'guess'; render(); } }, '🎯 El impostor quiere adivinar')));
  }

  function guessInput(i, lastChance) {
    const input = h('input', { type: 'text', maxlength: 40, placeholder: 'Ej: Riquelme', autocomplete: 'off' });
    const send = () => {
      const v = input.value.trim();
      if (!v) return;
      G.guessed.push(i);
      if (D.guessMatches(v, G.word)) {
        FX.banner('🎯 ¡ADIVINÓ!', G.players[i].name);
        return endLocal('impostor', `¡${G.players[i].name} adivinó la palabra! 🎯`, i);
      }
      FX.banner('❌ ¡FALLÓ!', `"${v}"`); FX.shake(); sound.play('lose');
      if (lastChance) return afterResult();
      G.players[i].alive = false;
      FX.toast(`${G.players[i].name} era impostor, falló y queda eliminado/a`, 'info', 4500);
      const w = checkWin();
      if (w) return endLocal(w.winner, w.msg);
      G.phase = G.backPhase === 'discuss' ? 'discuss' : G.backPhase;
      if (G.phase === 'discuss') G.endsAt = Date.now() + (G.remaining || 30000);
      render();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    setTimeout(() => input.focus(), 60);
    return h('div', { class: 'row' }, h('div', { class: 'grow' }, input), h('button', { class: 'btn danger', onclick: send }, '🎯 Adivinar'));
  }

  function toVote() {
    stopTimer();
    G.phase = 'vote';
    FX.banner('🗳️ ¡A VOTAR!');
    sound.play('vote');
    render();
  }

  function expel(i) {
    if (i == null) {
      G.result = { type: 'skip' };
      G.phase = 'result';
      sound.play('click');
      return render();
    }
    G.expelled = i;
    G.phase = 'suspense';
    render();
    sound.play('reveal');
    setTimeout(() => {
      G.players[i].alive = false;
      const wasImp = isImp(i);
      G.result = { type: 'expelled', i, wasImp };
      G.phase = 'result';
      if (wasImp) { FX.particles.burst({ count: 120 }); sound.play('crowd'); } else { FX.flashRed(); FX.shake(); sound.play('lose'); }
      render();
    }, 1800);
  }

  function checkWin() {
    if (G.impostors.length === 0) return null;
    const al = alive();
    const ai = al.filter(p => isImp(p.i)).length;
    if (ai === 0) return { winner: 'players', msg: G.impostors.length > 1 ? '¡Atraparon a todos los impostores! 🎉' : '¡Atraparon al impostor! 🎉' };
    if (ai >= al.length - ai) return { winner: 'impostor', msg: 'Los impostores son mayoría 😈' };
    return null;
  }

  function afterResult() {
    const r = G.result;
    if (G.impostors.length === 0) {
      if (r.type === 'skip') return endLocal('players', '¡No había impostor y se dieron cuenta! 🧠');
      return endLocal('chaos', '¡NO HABÍA IMPOSTOR! Expulsaron a un inocente 🌀');
    }
    const w = checkWin();
    if (w) return endLocal(w.winner, w.msg);
    if (G.round >= G.maxRounds) return endLocal('impostor', `El impostor sobrevivió ${G.maxRounds} rondas 😈`);
    G.round++;
    G.phase = 'clues';
    FX.banner(`🔁 RONDA ${G.round}`);
    sound.play('whistle');
    render();
  }

  function endLocal(winner, message, guesser) {
    stopTimer();
    G.over = { winner, message };
    G.phase = 'over';
    G.players.forEach(p => {
      if (winner === 'players' && !isImp(p.i)) scores[p.name] += 1 + (G.detective === p.i ? 1 : 0);
      if (winner === 'impostor' && isImp(p.i)) scores[p.name] += guesser === p.i ? 4 : 3;
    });
    // Estadísticas del dueño del celular (si está en la lista)
    const myName = (window.APP.profile().name || '').toLowerCase();
    const mine = G.players.find(p => p.name.toLowerCase() === myName);
    window.APP.recordGame({
      online: false, mode: G.mode,
      wasImpostor: mine ? isImp(mine.i) : false,
      won: mine ? (winner === 'players' ? !isImp(mine.i) : winner === 'impostor' ? isImp(mine.i) : false) : null,
      guessed: mine ? guesser === mine.i : false,
      detective: mine ? G.detective === mine.i : false
    });
    sound.play('whistle3');
    setTimeout(() => {
      if (winner === 'players') { FX.banner('🏆 ¡GANAN LOS JUGADORES!'); FX.celebrate('win'); }
      else if (winner === 'impostor') { FX.banner('😈 ¡GANA EL IMPOSTOR!'); FX.celebrate('impostor'); }
      else { FX.banner('🌀 CAOS'); FX.celebrate('chaos'); }
    }, 400);
    render();
  }
})();
