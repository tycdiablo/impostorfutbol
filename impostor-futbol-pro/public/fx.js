/* =========================================================================
   FX: fondos, partículas, confetti, sonidos, banners, toasts y preferencias
   ========================================================================= */
(function () {
  'use strict';

  // ------------------------------------------------------------ PREFERENCIAS
  const store = {
    get(key, def) {
      try { const v = localStorage.getItem('ifp_' + key); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem('ifp_' + key, JSON.stringify(val)); } catch (e) { /* sin storage */ }
    }
  };

  const THEMES = [
    { id: 'estadio', name: '🏟️ Estadio nocturno', preview: 'linear-gradient(160deg,#040b14,#0b2a1a)', particles: 'balls' },
    { id: 'cesped', name: '🌱 Césped', preview: 'repeating-linear-gradient(90deg,#15803d 0 18px,#16a34a 18px 36px)', particles: 'none' },
    { id: 'neon', name: '🌆 Neón retro', preview: 'linear-gradient(180deg,#0b0221,#2a0845 60%,#f472b6)', particles: 'stars' },
    { id: 'pizarra', name: '📋 Pizarra táctica', preview: 'radial-gradient(#34463e,#1a2420)', particles: 'chalk' },
    { id: 'atardecer', name: '🌅 Atardecer', preview: 'linear-gradient(180deg,#1e0b2e,#e2582b,#f6b04a)', particles: 'fireflies' },
    { id: 'bombonera', name: '💙💛 Azul y oro', preview: 'linear-gradient(180deg,#001a4d 0 38%,#fcd116 38% 62%,#001a4d 62%)', particles: 'confetti' },
    { id: 'monumental', name: '🤍❤️ Banda roja', preview: 'linear-gradient(135deg,#eee 38%,#e11d2e 38% 56%,#eee 56%)', particles: 'papelitos' },
    { id: 'hielo', name: '❄️ Hielo', preview: 'linear-gradient(160deg,#0c1a2b,#1e4a6e)', particles: 'snow' },
    { id: 'mundial', name: '🏆 Mundial', preview: 'linear-gradient(160deg,#4a0a1f,#7a1235)', particles: 'confetti' },
    { id: 'noche', name: '🌑 Modo noche', preview: 'linear-gradient(160deg,#000,#111827)', particles: 'stars' }
  ];
  const PARTICLES = [
    { id: 'auto', name: '✨ Según el fondo' },
    { id: 'balls', name: '⚽ Pelotas' },
    { id: 'confetti', name: '🎊 Confetti' },
    { id: 'papelitos', name: '📃 Papelitos' },
    { id: 'stars', name: '⭐ Estrellas' },
    { id: 'snow', name: '❄️ Nieve' },
    { id: 'fireflies', name: '🌟 Luciérnagas' },
    { id: 'chalk', name: '✖️ Tiza' },
    { id: 'none', name: '🚫 Ninguna' }
  ];

  const prefs = {
    theme: store.get('theme', 'estadio'),
    particles: store.get('particles', 'auto'),
    sound: store.get('sound', true),
    vibrate: store.get('vibrate', true),
    reduce: store.get('reduce', false)
  };

  function savePref(k, v) { prefs[k] = v; store.set(k, v); }

  function applyTheme(id) {
    if (!THEMES.find(t => t.id === id)) id = 'estadio';
    savePref('theme', id);
    document.body.dataset.theme = id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.body).getPropertyValue('--bg1').trim() || '#06120c';
    particles.setType(currentParticleType());
  }
  function currentParticleType() {
    if (prefs.particles !== 'auto') return prefs.particles;
    const t = THEMES.find(x => x.id === prefs.theme);
    return t ? t.particles : 'balls';
  }

  // ------------------------------------------------------------ PARTÍCULAS DE FONDO + CONFETTI
  const particles = (function () {
    const canvas = document.getElementById('particles');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, DPR = 1;
    let type = 'none';
    let ambient = [];
    let bursts = [];
    let running = false;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    const COLORS = ['#22c55e', '#facc15', '#38bdf8', '#f472b6', '#ef4444', '#ffffff', '#a78bfa', '#fb923c'];
    const rnd = (a, b) => a + Math.random() * (b - a);

    function makeAmbient(t) {
      const count = { balls: 14, confetti: 45, papelitos: 50, stars: 70, snow: 80, fireflies: 35, chalk: 18 }[t] || 0;
      const arr = [];
      for (let i = 0; i < count; i++) arr.push(spawn(t, true));
      return arr;
    }

    function spawn(t, anywhere) {
      const p = { x: rnd(0, W), y: anywhere ? rnd(0, H) : -20, rot: rnd(0, 6.28), vr: rnd(-0.02, 0.02), life: 1 };
      switch (t) {
        case 'balls': Object.assign(p, { s: rnd(14, 30), vx: rnd(-0.25, 0.25), vy: rnd(-0.35, -0.1), a: rnd(0.12, 0.3) }); if (!anywhere) p.y = H + 30; break;
        case 'confetti': Object.assign(p, { s: rnd(5, 10), vx: rnd(-0.3, 0.3), vy: rnd(0.4, 1.1), c: COLORS[(Math.random() * COLORS.length) | 0], a: 0.55 }); break;
        case 'papelitos': Object.assign(p, { s: rnd(6, 12), vx: rnd(-0.4, 0.4), vy: rnd(0.5, 1.3), c: Math.random() < 0.5 ? '#ffffff' : '#e11d2e', a: 0.65 }); break;
        case 'stars': Object.assign(p, { s: rnd(0.6, 2), vx: 0, vy: 0, tw: rnd(0, 6.28), a: 1 }); break;
        case 'snow': Object.assign(p, { s: rnd(1, 3.5), vx: rnd(-0.3, 0.3), vy: rnd(0.3, 1), a: rnd(0.4, 0.9) }); break;
        case 'fireflies': Object.assign(p, { s: rnd(1.5, 3), vx: rnd(-0.3, 0.3), vy: rnd(-0.3, 0.3), tw: rnd(0, 6.28), a: 1 }); break;
        case 'chalk': Object.assign(p, { s: rnd(10, 18), vx: rnd(-0.15, 0.15), vy: rnd(-0.15, 0.15), sym: Math.random() < 0.5 ? 'x' : 'o', a: rnd(0.12, 0.25) }); break;
      }
      return p;
    }

    function drawAmbient(p, t) {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (t === 'balls') {
        if (p.y < -40) Object.assign(p, spawn(t, false));
        ctx.globalAlpha = p.a;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.font = p.s + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⚽', 0, 0); ctx.restore();
      } else if (t === 'confetti' || t === 'papelitos') {
        p.vx += Math.sin(p.rot) * 0.01;
        if (p.y > H + 20) Object.assign(p, spawn(t, false));
        ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * 3);
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / (t === 'papelitos' ? 1.4 : 2)); ctx.restore();
      } else if (t === 'stars') {
        p.tw += 0.03;
        ctx.globalAlpha = 0.35 + Math.sin(p.tw) * 0.35; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.fill();
      } else if (t === 'snow') {
        p.vx += Math.sin(p.y / 40) * 0.005;
        if (p.y > H + 10) Object.assign(p, spawn(t, false));
        ctx.globalAlpha = p.a; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.fill();
      } else if (t === 'fireflies') {
        p.tw += 0.05; p.vx += rnd(-0.02, 0.02); p.vy += rnd(-0.02, 0.02);
        p.vx = Math.max(-0.5, Math.min(0.5, p.vx)); p.vy = Math.max(-0.5, Math.min(0.5, p.vy));
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.globalAlpha = 0.4 + Math.sin(p.tw) * 0.4;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 5);
        g.addColorStop(0, 'rgba(255,230,140,1)'); g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 5, 0, 6.28); ctx.fill();
      } else if (t === 'chalk') {
        if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) Object.assign(p, spawn(t, true));
        ctx.globalAlpha = p.a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath();
        if (p.sym === 'x') { ctx.moveTo(-p.s / 2, -p.s / 2); ctx.lineTo(p.s / 2, p.s / 2); ctx.moveTo(p.s / 2, -p.s / 2); ctx.lineTo(-p.s / 2, p.s / 2); }
        else ctx.arc(0, 0, p.s / 2, 0, 6.28);
        ctx.stroke(); ctx.restore();
      }
    }

    function burst(opts) {
      opts = opts || {};
      const n = opts.count || 140;
      const colors = opts.colors || COLORS;
      const ox = opts.x != null ? opts.x : W / 2;
      const oy = opts.y != null ? opts.y : H * 0.35;
      for (let i = 0; i < n; i++) {
        const ang = rnd(0, 6.28), sp = rnd(3, opts.power || 11);
        bursts.push({
          x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - rnd(2, 6),
          s: rnd(5, 11), c: colors[(Math.random() * colors.length) | 0], rot: rnd(0, 6.28), vr: rnd(-0.3, 0.3),
          life: 1, decay: rnd(0.006, 0.014), emoji: opts.emoji ? opts.emoji[(Math.random() * opts.emoji.length) | 0] : null
        });
      }
      start();
    }

    function rain(emojiList, count) {
      for (let i = 0; i < (count || 40); i++) {
        bursts.push({ x: rnd(0, W), y: rnd(-H * 0.6, -20), vx: rnd(-1, 1), vy: rnd(2, 5), s: rnd(22, 38), rot: rnd(0, 6.28), vr: rnd(-0.08, 0.08), life: 1, decay: 0.004, emoji: emojiList[(Math.random() * emojiList.length) | 0], noGrav: true });
      }
      start();
    }

    function frame() {
      ctx.clearRect(0, 0, W, H);
      if (!document.body.classList.contains('reduce-motion')) ambient.forEach(p => drawAmbient(p, type));
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (!p.noGrav) { p.vy += 0.22; p.vx *= 0.985; }
        p.life -= p.decay;
        if (p.life <= 0 || p.y > H + 60) { bursts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, p.life * 1.5);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (p.emoji) { ctx.font = p.s * (p.noGrav ? 1 : 2.2) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText(p.emoji, 0, 0); }
        else { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (ambient.length || bursts.length) requestAnimationFrame(frame);
      else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

    function setType(t) {
      type = t;
      ambient = t === 'none' ? [] : makeAmbient(t);
      start();
    }

    return { setType, burst, rain };
  })();

  // ------------------------------------------------------------ SONIDO (WebAudio, sin archivos)
  const sound = (function () {
    let ctx = null;
    function ac() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(freq, dur, type, vol, delay, slideTo) {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    function noise(dur, vol, delay, freq) {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 0.7;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f).connect(g).connect(c.destination);
      src.start(t0); src.stop(t0 + dur);
    }
    function whistle(delay) {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = 2650;
      lfo.frequency.value = 38; lg.gain.value = 120;
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
      g.gain.setValueAtTime(0.12, t0 + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(g).connect(c.destination);
      o.start(t0); lfo.start(t0); o.stop(t0 + 0.45); lfo.stop(t0 + 0.45);
    }
    const S = {
      click: () => tone(660, 0.06, 'triangle', 0.08),
      pop: () => { tone(520, 0.08, 'sine', 0.15, 0, 900); },
      tick: () => tone(1200, 0.04, 'square', 0.04),
      whistle: () => whistle(0),
      whistle3: () => { whistle(0); whistle(0.5); whistle(1.0); },
      turn: () => { tone(660, 0.12, 'triangle', 0.18); tone(990, 0.18, 'triangle', 0.18, 0.12); },
      reveal: () => { tone(220, 0.4, 'sawtooth', 0.06, 0, 440); tone(880, 0.25, 'sine', 0.12, 0.35); },
      impostor: () => { tone(300, 0.3, 'sawtooth', 0.09, 0, 120); tone(140, 0.5, 'square', 0.06, 0.25); },
      vote: () => { tone(200, 0.12, 'square', 0.08); noise(0.15, 0.15, 0, 600); },
      win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.13)); noise(1.6, 0.18, 0.2, 1100); },
      lose: () => { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.32, 'sawtooth', 0.07, i * 0.2)); },
      crowd: () => noise(1.8, 0.2, 0, 800),
      error: () => tone(160, 0.2, 'square', 0.07)
    };
    return {
      play(name) {
        if (!prefs.sound || !S[name]) return;
        try { S[name](); } catch (e) { /* audio no disponible */ }
      }
    };
  })();

  function vibrate(pattern) {
    if (prefs.vibrate && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { /* nada */ } }
  }

  // ------------------------------------------------------------ BANNERS / TOASTS / EFECTOS DOM
  function banner(text, sub, ms) {
    const el = document.getElementById('banner');
    el.innerHTML = '';
    const b = document.createElement('div');
    b.className = 'b';
    b.textContent = text;
    if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
    el.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.remove(); }, ms || 1900);
  }

  function toast(text, type, ms) {
    const wrap = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = text;
    wrap.appendChild(t);
    if (type === 'error') sound.play('error');
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms || 3200);
  }

  function shake(el) {
    el = el || document.getElementById('app');
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    vibrate([60, 40, 60]);
  }
  function flashRed() {
    document.body.classList.remove('flash-red'); void document.body.offsetWidth; document.body.classList.add('flash-red');
    setTimeout(() => document.body.classList.remove('flash-red'), 700);
  }

  function floatReaction(emoji, name) {
    const el = document.createElement('div');
    el.className = 'floating-react';
    el.style.left = (10 + Math.random() * 80) + 'vw';
    el.textContent = emoji;
    if (name) { const s = document.createElement('small'); s.textContent = name; el.appendChild(s); }
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  }

  function celebrate(kind) {
    if (kind === 'win') {
      particles.burst({ count: 180 });
      setTimeout(() => particles.burst({ count: 120, x: window.innerWidth * 0.2 }), 300);
      setTimeout(() => particles.burst({ count: 120, x: window.innerWidth * 0.8 }), 500);
      particles.rain(['⚽', '🏆', '🎉', '⭐'], 30);
      sound.play('win');
      vibrate([80, 60, 80, 60, 200]);
    } else if (kind === 'impostor') {
      particles.rain(['😈', '🕵️', '🎭', '🟥'], 40);
      particles.burst({ count: 120, colors: ['#ef4444', '#7f1d1d', '#111827', '#f97316'] });
      sound.play('impostor');
      vibrate([200, 80, 200]);
    } else if (kind === 'chaos') {
      particles.rain(['🌀', '🤡', '❓', '💫'], 50);
      sound.play('lose');
    } else if (kind === 'lose') {
      particles.rain(['😭', '💔', '🟥'], 25);
      sound.play('lose');
    }
  }

  // ------------------------------------------------------------ MODAL DE AJUSTES
  function setupSettingsModal() {
    const grid = document.getElementById('theme-grid');
    grid.innerHTML = '';
    THEMES.forEach(t => {
      const b = document.createElement('button');
      b.className = 'theme-opt' + (prefs.theme === t.id ? ' sel' : '');
      b.style.background = t.preview;
      b.textContent = t.name;
      b.onclick = () => { applyTheme(t.id); sound.play('pop'); setupSettingsModal(); };
      grid.appendChild(b);
    });
    const chips = document.getElementById('particle-chips');
    chips.innerHTML = '';
    PARTICLES.forEach(p => {
      const b = document.createElement('button');
      b.className = 'chip' + (prefs.particles === p.id ? ' on' : '');
      b.textContent = p.name;
      b.onclick = () => { savePref('particles', p.id); particles.setType(currentParticleType()); setupSettingsModal(); };
      chips.appendChild(b);
    });
    const os = document.getElementById('opt-sound');
    const ov = document.getElementById('opt-vibrate');
    const or = document.getElementById('opt-reduce');
    os.checked = prefs.sound; ov.checked = prefs.vibrate; or.checked = prefs.reduce;
    os.onchange = () => { savePref('sound', os.checked); updateSoundBtn(); sound.play('pop'); };
    ov.onchange = () => { savePref('vibrate', ov.checked); vibrate(80); };
    or.onchange = () => { savePref('reduce', or.checked); document.body.classList.toggle('reduce-motion', or.checked); };
  }
  function updateSoundBtn() {
    const b = document.getElementById('sound-btn');
    if (b) b.textContent = prefs.sound ? '🔊' : '🔇';
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    if (id === 'settings-modal') setupSettingsModal();
    m.classList.remove('hidden');
  }

  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    if (open) { openModal(open.dataset.open); sound.play('click'); }
    const close = e.target.closest('[data-close]');
    if (close) close.closest('.modal').classList.add('hidden');
    if (e.target.classList && e.target.classList.contains('modal')) e.target.classList.add('hidden');
  });

  document.getElementById('sound-btn').addEventListener('click', () => {
    savePref('sound', !prefs.sound); updateSoundBtn(); sound.play('pop');
  });

  // Init
  document.body.classList.toggle('reduce-motion', prefs.reduce);
  applyTheme(prefs.theme);
  updateSoundBtn();

  window.FX = { store, prefs, savePref, applyTheme, particles, sound, vibrate, banner, toast, shake, flashRed, floatReaction, celebrate, openModal, THEMES };
})();
