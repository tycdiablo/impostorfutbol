// =============================================================================
//  IMPOSTOR FÚTBOL — MODO LEGACY
//  Mismas pantallas, textos y reglas que el juego original, pero con todas las
//  categorías nuevas. Incluye un Modo Offline (un solo dispositivo).
// =============================================================================
(function () {
    'use strict';
    const D = window.IMPOSTOR_DATA;
    const $ = (id) => document.getElementById(id);
    const SERVER = (window.IMPOSTOR_SERVER_URL || '').replace(/\/$/, '');

    // --- Elementos del DOM (iguales al original) ---
    const usernameScreen = $('username-screen');
    const usernameInput = $('username-input');
    const setUsernameBtn = $('set-username-btn');
    const youAreAdminMessage = $('you-are-admin-message');
    const gameInfoDisplay = $('game-info-display');
    const voteTieSection = $('vote-tie-section');
    const tieVoteOptions = $('tie-vote-options');
    const tieCandidatesInfo = $('tie-candidates-info');
    const mainMenu = $('main-menu');
    const publicRoomsSection = $('public-rooms-section');
    const publicRoomsList = $('public-rooms-list');
    const privateRoomsMenu = $('private-rooms-menu');
    const joinPrivateRoomInput = $('join-private-room-input');
    const roomLobby = $('room-lobby');
    const roomCodeDisplay = $('room-code');
    const playersInRoomList = $('players-in-room');
    const startGameBtn = $('start-game-btn');
    const categorySelect = $('category-select');
    const categoryLabel = $('category-label');
    const gameScreen = $('game-screen');
    const gameStatus = $('game-status');
    const playerRoleDisplay = $('player-role-display');
    const roleCategory = $('role-category');
    const timerDisplay = $('timer-display');
    const clueInputSection = $('clue-input-section');
    const clueInput = $('clue-input');
    const sendClueBtn = $('send-clue-btn');
    const currentClues = $('current-clues');
    const discussionSection = $('discussion-section');
    const chatMessages = $('chat-messages');
    const chatInput = $('chat-input');
    const sendChatBtn = $('send-chat-btn');
    const votingSection = $('voting-section');
    const votingOptions = $('voting-options');
    const resultsScreen = $('results-screen');
    const expelledPlayerInfo = $('expelled-player-info');
    const gameEndMessage = $('game-end-message');
    const backToLobbyBtn = $('back-to-lobby-btn');
    const exitGameBtn = $('exit-game-btn');
    const offlineSetup = $('offline-setup');
    const offlineGame = $('offline-game');

    const ALL_SCREENS = [usernameScreen, mainMenu, publicRoomsSection, privateRoomsMenu, roomLobby, gameScreen, offlineSetup, offlineGame];

    let socket = null;
    let currentRoomId = null;
    let username = '';
    let timerInterval = null;
    let isAdmin = false;
    let playersById = {};
    let pendingRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase().trim();

    function showScreen(screen) {
        ALL_SCREENS.forEach(s => s.classList.add('hidden'));
        resultsScreen.classList.add('hidden');
        voteTieSection.classList.add('hidden');
        youAreAdminMessage.classList.add('hidden');
        screen.classList.remove('hidden');
    }

    // Opciones de categoría (Todas / grupos / cada categoría)
    function fillCategorySelect(select) {
        select.innerHTML = '';
        const add = (parent, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; parent.appendChild(o); };
        add(select, 'all', `Todas las categorías (${D.totalItems()} palabras)`);
        const groups = document.createElement('optgroup');
        groups.label = 'Grupos';
        Object.entries(D.GROUPS).forEach(([g, info]) => add(groups, 'group:' + g, `${info.emoji} ${info.name}`));
        select.appendChild(groups);
        Object.entries(D.GROUPS).forEach(([g, info]) => {
            const og = document.createElement('optgroup');
            og.label = info.name;
            D.CATEGORIES.filter(c => c.group === g).forEach(c => add(og, c.id, `${c.emoji} ${c.name} (${c.items.length})`));
            select.appendChild(og);
        });
    }
    function categoriesFor(choice) {
        if (!choice || choice === 'all') return D.CATEGORIES.map(c => c.id);
        if (choice.startsWith('group:')) return D.CATEGORIES.filter(c => c.group === choice.slice(6)).map(c => c.id);
        return [choice];
    }
    fillCategorySelect(categorySelect);
    fillCategorySelect($('offline-category-select'));

    function clearTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }

    function resetGameUI() {
        clearTimer();
        playerRoleDisplay.className = '';
        playerRoleDisplay.textContent = '';
        roleCategory.textContent = '';
        timerDisplay.textContent = '';
        gameInfoDisplay.textContent = '';
        clueInputSection.classList.add('hidden');
        currentClues.innerHTML = '';
        discussionSection.classList.add('hidden');
        chatMessages.innerHTML = '';
        votingSection.classList.add('hidden');
        votingOptions.innerHTML = '';
        voteTieSection.classList.add('hidden');
        resultsScreen.classList.add('hidden');
        expelledPlayerInfo.innerHTML = '';
        gameEndMessage.innerHTML = '';
        gameStatus.textContent = 'Esperando que el juego comience...';
    }

    function addChatLine(html, style) {
        const p = document.createElement('p');
        if (style) Object.assign(p.style, style);
        p.innerHTML = html;
        chatMessages.appendChild(p);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------------------------------------------------------------- NOMBRE
    try {
        const pro = JSON.parse(localStorage.getItem('ifp_profile') || 'null');
        usernameInput.value = localStorage.getItem('ifp_legacy_name') || (pro && pro.name) || '';
    } catch (e) { /* sin storage */ }

    setUsernameBtn.addEventListener('click', () => {
        username = usernameInput.value.trim();
        if (!username) return alert('Por favor, ingresa un nombre de usuario.');
        try { localStorage.setItem('ifp_legacy_name', username); } catch (e) { /* nada */ }
        if (socket) socket.emit('set username', username);
        showScreen(mainMenu);
        if (pendingRoom && socket && socket.connected) { socket.emit('join room', pendingRoom); pendingRoom = ''; }
    });
    usernameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') { e.preventDefault(); setUsernameBtn.click(); } });

    // ---------------------------------------------------------------- MENÚ
    function needSocket() {
        if (!socket || !socket.connected) { alert('No hay conexión con el servidor. Podés jugar en Modo Offline.'); return false; }
        return true;
    }
    $('public-rooms-btn').addEventListener('click', () => { if (!needSocket()) return; showScreen(publicRoomsSection); socket.emit('get public rooms'); });
    $('private-rooms-menu-btn').addEventListener('click', () => showScreen(privateRoomsMenu));
    $('create-private-room-btn').addEventListener('click', () => { if (needSocket()) socket.emit('create private room'); });
    $('create-public-room-btn').addEventListener('click', () => { if (needSocket()) socket.emit('create public room'); });
    $('join-private-room-btn').addEventListener('click', () => {
        const roomId = joinPrivateRoomInput.value.trim().toUpperCase();
        if (!roomId) return alert('Ingresa un código de sala.');
        if (needSocket()) socket.emit('join private room', roomId);
    });
    joinPrivateRoomInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') $('join-private-room-btn').click(); });
    $('back-to-main-menu-from-public').addEventListener('click', () => showScreen(mainMenu));
    $('back-to-main-menu-from-private').addEventListener('click', () => showScreen(mainMenu));

    function leaveRoom() {
        if (socket) socket.emit('leave room');
        currentRoomId = null;
        isAdmin = false;
        startGameBtn.disabled = true;
        resetGameUI();
        history.replaceState(null, '', location.pathname);
        showScreen(mainMenu);
    }
    $('leave-room-btn').addEventListener('click', leaveRoom);
    exitGameBtn.addEventListener('click', leaveRoom);

    startGameBtn.addEventListener('click', () => socket.emit('start game'));
    categorySelect.addEventListener('change', () => socket.emit('set category', categorySelect.value));

    sendClueBtn.addEventListener('click', () => {
        const clue = clueInput.value.trim();
        if (!clue) return;
        socket.emit('send clue', clue);
        clueInput.value = '';
        sendClueBtn.disabled = true;
    });
    clueInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendClueBtn.click(); } });
    sendChatBtn.addEventListener('click', () => {
        const message = chatInput.value.trim();
        if (!message) return;
        socket.emit('chat message', message);
        chatInput.value = '';
    });
    chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChatBtn.click(); } });

    $('copy-invite-link-btn').addEventListener('click', () => {
        const inviteLink = location.origin + location.pathname + `?room=${currentRoomId}`;
        (navigator.clipboard ? navigator.clipboard.writeText(inviteLink) : Promise.reject())
            .then(() => alert('¡Enlace de invitación copiado al portapapeles!'))
            .catch(() => prompt('Copiá este enlace:', inviteLink));
    });

    backToLobbyBtn.addEventListener('click', () => { if (isAdmin) socket.emit('back to lobby request'); });

    // ---------------------------------------------------------------- SOCKET.IO
    function loadSocketIO() {
        return new Promise((resolve, reject) => {
            if (window.io) return resolve();
            const s = document.createElement('script');
            s.src = SERVER + '/socket.io/socket.io.js';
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

    function updatePlayersList(players) {
        playersInRoomList.innerHTML = '';
        playersById = {};
        players.forEach(p => {
            playersById[p.id] = p.username;
            const li = document.createElement('li');
            li.dataset.playerId = p.id;
            let status = '';
            if (p.id === socket.id) status += ' (Tú)';
            if (p.id === currentAdminId) status += ' (Admin)';
            if (p.eliminated) status += ' (Eliminado/Desconectado)';
            li.textContent = p.username + status;
            playersInRoomList.appendChild(li);
        });
        startGameBtn.disabled = (players.length < 3 || !isAdmin);
        youAreAdminMessage.classList.toggle('hidden', !isAdmin || roomLobby.classList.contains('hidden'));
    }
    let currentAdminId = null;
    let lastPlayers = [];

    function enterLobby(data) {
        currentRoomId = data.roomId;
        currentAdminId = data.adminId;
        isAdmin = data.adminId === socket.id;
        roomCodeDisplay.textContent = data.roomId;
        history.replaceState(null, '', '?room=' + data.roomId);
        resetGameUI();
        showScreen(roomLobby);
        lastPlayers = data.players;
        updatePlayersList(data.players);
    }

    function startCountdown(phase, duration) {
        clearTimer();
        let timeLeft = duration;
        const label = phase.replace('-', ' ').toUpperCase();
        const paint = () => {
            if (phase === 'thinking') timerDisplay.textContent = timeLeft > 0 ? `Tiempo para pensar: ${timeLeft}s` : '¡A dar pistas!';
            else timerDisplay.textContent = timeLeft > 0 ? `Fase: ${label}. Tiempo restante: ${timeLeft}s` : `¡Fase ${label} terminada!`;
        };
        paint();
        timerInterval = setInterval(() => { timeLeft--; paint(); if (timeLeft <= 0) clearTimer(); }, 1000);
    }

    function bindSocket() {
        socket.on('connect', () => {
            if (username) socket.emit('set username', username);
            if (username && pendingRoom) { socket.emit('join room', pendingRoom); pendingRoom = ''; }
        });
        socket.on('room created', enterLobby);
        socket.on('joined room', enterLobby);
        socket.on('join room error', (message) => alert(`Error al unirse a la sala: ${message}`));
        socket.on('update room players', (players) => { lastPlayers = players; updatePlayersList(players); });
        socket.on('room settings', (s) => {
            currentAdminId = s.adminId;
            isAdmin = s.adminId === socket.id;
            categorySelect.value = s.category;
            categorySelect.disabled = !isAdmin;
            categoryLabel.textContent = s.categoryLabel;
            updatePlayersList(lastPlayers);
        });

        socket.on('game starting', (message) => {
            resetGameUI();
            showScreen(gameScreen);
            gameStatus.textContent = message;
        });

        socket.on('game started', (data) => {
            gameStatus.textContent = '¡El juego ha comenzado!';
            if (data.role === 'impostor') {
                playerRoleDisplay.textContent = 'IMPOSTOR';
                playerRoleDisplay.className = 'impostor-bg';
                roleCategory.textContent = '';
            } else {
                playerRoleDisplay.textContent = data.target;
                playerRoleDisplay.className = 'player-bg';
                roleCategory.textContent = data.category ? `Categoría: ${data.category}` : '';
            }
            showScreen(gameScreen);
        });

        socket.on('phase timer', (data) => startCountdown(data.phase, data.duration));

        socket.on('start clue giving', () => {
            clueInputSection.classList.remove('hidden');
            sendClueBtn.disabled = true;
            clueInput.value = '';
            currentClues.innerHTML = '';
            discussionSection.classList.add('hidden');
            votingSection.classList.add('hidden');
            voteTieSection.classList.add('hidden');
            resultsScreen.classList.add('hidden');
            gameStatus.textContent = '¡Es hora de dar pistas!';
            gameInfoDisplay.textContent = 'Esperando tu turno para dar pista...';
        });

        socket.on('your turn for clue', (playerId, name) => {
            if (playerId === socket.id) {
                sendClueBtn.disabled = false;
                gameInfoDisplay.textContent = '¡Es TU TURNO! Da tu pista (1 o 2 palabras).';
                clueInput.focus();
            } else {
                sendClueBtn.disabled = true;
                gameInfoDisplay.textContent = `Turno de ${name || playersById[playerId] || 'otro jugador'}...`;
            }
        });

        socket.on('new clue', (data) => {
            const li = document.createElement('li');
            li.textContent = `${data.username}: ${data.clue}`;
            currentClues.appendChild(li);
        });

        socket.on('start discussion', (clues) => {
            clueInputSection.classList.add('hidden');
            discussionSection.classList.remove('hidden');
            gameStatus.textContent = '¡Hora de discutir!';
            gameInfoDisplay.textContent = '¡Discusión en curso! (45 segundos)';
            chatMessages.innerHTML = '';
            addChatLine('<strong>--- Pistas dadas: ---</strong>');
            clues.forEach(c => addChatLine(`<strong>${esc(c.username)}:</strong> ${esc(c.clue)}`));
            addChatLine('<strong>--- Chat de discusión: ---</strong>');
            chatInput.focus();
        });

        socket.on('chat message', (data) => addChatLine(`<strong>${esc(data.username)}:</strong> ${esc(data.message)}`));

        function voteButtons(container, players, label, event) {
            container.innerHTML = '';
            players.forEach(p => {
                if (p.id === socket.id) return;
                const button = document.createElement('button');
                button.textContent = `${label} ${p.username}`;
                button.onclick = () => {
                    socket.emit(event, p.id);
                    Array.from(container.children).forEach(btn => { btn.disabled = true; });
                };
                container.appendChild(button);
            });
            const me = lastPlayers.find(p => p.id === socket.id);
            if (me && me.eliminated) Array.from(container.children).forEach(btn => { btn.disabled = true; });
        }

        socket.on('start voting', (players) => {
            discussionSection.classList.add('hidden');
            votingSection.classList.remove('hidden');
            voteTieSection.classList.add('hidden');
            gameStatus.textContent = '¡Es hora de votar!';
            gameInfoDisplay.textContent = 'Vota por quién crees que es el impostor (30 segundos).';
            voteButtons(votingOptions, players, 'Votar a', 'cast vote');
        });

        socket.on('vote tie', (data) => {
            votingSection.classList.add('hidden');
            voteTieSection.classList.remove('hidden');
            gameStatus.textContent = '¡Votación empatada!';
            gameInfoDisplay.textContent = 'Hay un empate. Si lo deseas, cambia tu voto (20 segundos).';
            const names = data.candidates.map(id => (data.currentPlayers.find(p => p.id === id) || {}).username || 'Desconocido');
            tieCandidatesInfo.textContent = `Candidatos empatados: ${names.join(', ')}.`;
            voteButtons(tieVoteOptions, data.currentPlayers, 'Cambiar voto a', 'change vote');
        });

        socket.on('vote changed', (data) => {
            const p = document.createElement('p');
            p.style.fontStyle = 'italic';
            p.textContent = `${data.voterName || 'Alguien'} cambió su voto a ${data.newVoteName || 'alguien'}.`;
            tieCandidatesInfo.after(p);
        });

        socket.on('vote results', (data) => {
            votingSection.classList.add('hidden');
            voteTieSection.classList.add('hidden');
            resultsScreen.classList.remove('hidden');
            gameInfoDisplay.textContent = '';
            gameStatus.textContent = 'Resultados de la votación:';
            let message = `El jugador expulsado es: <strong>${esc(data.expelledPlayer)}</strong>.`;
            if (data.impostorRevealed) {
                message += '<br>¡Era el <strong>IMPOSTOR</strong>!';
                expelledPlayerInfo.style.color = 'lightgreen';
            } else {
                message += '<br>¡No era el impostor!';
                expelledPlayerInfo.style.color = 'red';
            }
            expelledPlayerInfo.innerHTML = message;
            gameEndMessage.innerHTML = '';
            backToLobbyBtn.classList.add('hidden');
            exitGameBtn.classList.add('hidden');
        });

        socket.on('game continues', (message) => {
            resultsScreen.classList.add('hidden');
            discussionSection.classList.add('hidden');
            votingSection.classList.add('hidden');
            voteTieSection.classList.add('hidden');
            gameStatus.textContent = message;
            currentClues.innerHTML = '';
            chatMessages.innerHTML = '';
            gameInfoDisplay.textContent = 'Comienza una nueva ronda de pistas.';
        });

        socket.on('game over', (data) => {
            clearTimer();
            clueInputSection.classList.add('hidden');
            discussionSection.classList.add('hidden');
            votingSection.classList.add('hidden');
            voteTieSection.classList.add('hidden');
            resultsScreen.classList.remove('hidden');
            gameStatus.textContent = '¡Juego Terminado!';
            timerDisplay.textContent = '';
            gameInfoDisplay.textContent = '';
            gameEndMessage.innerHTML = `<strong>${esc(data.message)}</strong><br>El impostor era: ${esc(data.impostorRevealed)}<br>La palabra era: <strong>${esc(data.target || '')}</strong>${data.category ? ' (' + esc(data.category) + ')' : ''}`;
            gameEndMessage.style.color = data.winner === 'players' ? 'lightgreen' : 'gold';
            backToLobbyBtn.classList.toggle('hidden', !isAdmin);
            exitGameBtn.classList.remove('hidden');
        });

        socket.on('player eliminated', (name) => addChatLine(`${esc(name)} ha sido eliminado o se ha desconectado.`, { fontStyle: 'italic', color: 'orange' }));

        socket.on('back to lobby', (data) => {
            resetGameUI();
            isAdmin = data.adminId === socket.id;
            currentAdminId = data.adminId;
            showScreen(roomLobby);
            updatePlayersList(lastPlayers);
        });

        socket.on('you are admin', () => {
            isAdmin = true;
            currentAdminId = socket.id;
            updatePlayersList(lastPlayers);
            alert('¡Eres el nuevo administrador de la sala!');
        });

        socket.on('game error', (message) => alert(`Error del juego: ${message}`));

        function renderRooms(rooms) {
            publicRoomsList.innerHTML = '';
            if (!rooms.length) { publicRoomsList.innerHTML = '<p>No hay salas públicas disponibles. ¡Crea una!</p>'; return; }
            rooms.forEach(room => {
                const div = document.createElement('div');
                div.textContent = `Sala ${room.id} (${room.playersCount}/15 jugadores) · ${room.category} `;
                const b = document.createElement('button');
                b.textContent = 'Unirse';
                b.onclick = () => socket.emit('join public room', room.id);
                div.appendChild(b);
                publicRoomsList.appendChild(div);
            });
        }
        socket.on('public rooms list', renderRooms);
        socket.on('public rooms updated', (rooms) => { if (!publicRoomsSection.classList.contains('hidden')) renderRooms(rooms); });
    }

    loadSocketIO().then(() => {
        socket = window.io(SERVER + '/legacy');
        bindSocket();
    }).catch(() => { /* sin servidor: queda el Modo Offline */ });

    // =========================================================================
    //  MODO OFFLINE — mismas fases y tiempos que el original, en un dispositivo
    // =========================================================================
    const TIMES = { thinking: 12, clue: 30, discussion: 45 };
    const offPlayersList = $('offline-players');
    const offNameInput = $('offline-name-input');
    const offStartBtn = $('offline-start-btn');
    const offCategory = $('offline-category-select');
    const offStatus = $('off-status');
    const offRole = $('off-role');
    const offRoleCat = $('off-role-category');
    const offTimer = $('off-timer');
    const offInfo = $('off-info');
    const offActions = $('off-actions');
    const offClueSection = $('off-clue-section');
    const offClueInput = $('off-clue-input');
    const offClues = $('off-clues');
    const offVoting = $('off-voting-section');
    const offVotingTitle = $('off-voting-title');
    const offTieInfo = $('off-tie-info');
    const offVotingOptions = $('off-voting-options');
    const offResults = $('off-results');
    const offExpelled = $('off-expelled-info');
    const offEnd = $('off-end-message');

    let offNames = [];
    try { offNames = JSON.parse(localStorage.getItem('ifp_legacy_offline') || '[]'); offCategory.value = localStorage.getItem('ifp_legacy_offline_cat') || 'all'; } catch (e) { offNames = []; }
    let G = null;
    let offInterval = null;

    function saveOffline() {
        try { localStorage.setItem('ifp_legacy_offline', JSON.stringify(offNames)); localStorage.setItem('ifp_legacy_offline_cat', offCategory.value); } catch (e) { /* nada */ }
    }

    function renderOfflinePlayers() {
        offPlayersList.innerHTML = '';
        offNames.forEach((n, i) => {
            const li = document.createElement('li');
            li.textContent = n;
            const b = document.createElement('button');
            b.className = 'remove-btn';
            b.textContent = '✕';
            b.onclick = () => { offNames.splice(i, 1); saveOffline(); renderOfflinePlayers(); };
            li.appendChild(b);
            offPlayersList.appendChild(li);
        });
        offStartBtn.disabled = offNames.length < 3;
    }

    $('offline-btn').addEventListener('click', () => {
        if (!offNames.length && username) offNames.push(username);
        renderOfflinePlayers();
        showScreen(offlineSetup);
        offNameInput.focus();
    });
    $('offline-add-btn').addEventListener('click', () => {
        const n = offNameInput.value.trim().slice(0, 15);
        if (!n) return alert('Ingresa un nombre.');
        if (offNames.some(x => x.toLowerCase() === n.toLowerCase())) return alert('Ese nombre ya está en la lista.');
        if (offNames.length >= 15) return alert('Máximo 15 jugadores.');
        offNames.push(n);
        offNameInput.value = '';
        saveOffline();
        renderOfflinePlayers();
        offNameInput.focus();
    });
    offNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('offline-add-btn').click(); } });
    offCategory.addEventListener('change', saveOffline);
    $('offline-back-btn').addEventListener('click', () => showScreen(mainMenu));
    offStartBtn.addEventListener('click', startOffline);

    function stopOff() { if (offInterval) { clearInterval(offInterval); offInterval = null; } }
    function offCountdown(phase, seconds, onEnd) {
        stopOff();
        let t = seconds;
        const label = phase.replace('-', ' ').toUpperCase();
        const paint = () => {
            if (phase === 'thinking') offTimer.textContent = t > 0 ? `Tiempo para pensar: ${t}s` : '¡A dar pistas!';
            else offTimer.textContent = t > 0 ? `Fase: ${label}. Tiempo restante: ${t}s` : `¡Fase ${label} terminada!`;
        };
        paint();
        offInterval = setInterval(() => { t--; paint(); if (t <= 0) { stopOff(); onEnd(); } }, 1000);
    }
    function button(text, onclick) { const b = document.createElement('button'); b.textContent = text; b.onclick = onclick; return b; }
    function setActions(...btns) { offActions.innerHTML = ''; btns.forEach(b => offActions.appendChild(b)); }
    function hideRole() { offRole.className = 'role-display'; offRole.textContent = ''; offRoleCat.textContent = ''; }
    const activeOff = () => G.players.filter(p => !p.eliminated);

    function resetOfflineUI() {
        stopOff();
        hideRole();
        offTimer.textContent = '';
        offInfo.textContent = '';
        offActions.innerHTML = '';
        offClueSection.classList.add('hidden');
        offClues.innerHTML = '';
        offVoting.classList.add('hidden');
        offVotingOptions.innerHTML = '';
        offTieInfo.textContent = '';
        offResults.classList.add('hidden');
        ['off-continue-btn', 'off-back-lobby-btn', 'off-exit-btn'].forEach(id => $(id).classList.add('hidden'));
    }

    function startOffline() {
        if (offNames.length < 3) return alert('Se necesitan al menos 3 jugadores para empezar el juego.');
        saveOffline();
        const pick = D.pickWord(categoriesFor(offCategory.value));
        G = {
            players: offNames.map((name, i) => ({ id: i, name, eliminated: false })),
            impostor: Math.floor(Math.random() * offNames.length),
            word: pick.word,
            category: `${pick.categoryEmoji} ${pick.categoryName}`,
            revealIdx: 0
        };
        resetOfflineUI();
        showScreen(offlineGame);
        offStatus.textContent = 'El juego comenzará en breve...';
        showPass();
    }

    // 1) Cada jugador ve su rol en secreto
    function showPass() {
        hideRole();
        const p = G.players[G.revealIdx];
        offStatus.textContent = '¡El juego ha comenzado!';
        offInfo.textContent = `Pasale el dispositivo a ${p.name} (${G.revealIdx + 1} de ${G.players.length}).`;
        setActions(button(`Soy ${p.name}, ver mi rol`, () => {
            if (p.id === G.impostor) { offRole.textContent = 'IMPOSTOR'; offRole.className = 'role-display impostor-bg'; }
            else { offRole.textContent = G.word; offRole.className = 'role-display player-bg'; offRoleCat.textContent = `Categoría: ${G.category}`; }
            offInfo.textContent = `${p.name}, memorizá tu rol y ocultalo antes de pasar.`;
            setActions(button('Ocultar y pasar', () => {
                G.revealIdx++;
                if (G.revealIdx < G.players.length) showPass();
                else startThinking();
            }));
        }));
    }

    // 2) 12 segundos para pensar
    function startThinking() {
        hideRole();
        setActions();
        offStatus.textContent = '¡Todos vieron su rol!';
        offInfo.textContent = 'Piensen su pista...';
        offCountdown('thinking', TIMES.thinking, startClueGiving);
    }

    // 3) Ronda de pistas: cada uno escribe su pista en su turno (30s)
    function startClueGiving() {
        G.order = activeOff().map(p => p.id);
        G.turn = 0;
        G.clues = [];
        offClues.innerHTML = '';
        offResults.classList.add('hidden');
        offVoting.classList.add('hidden');
        offStatus.textContent = '¡Es hora de dar pistas!';
        nextClueTurn();
    }
    function addOffClue(name, clue) {
        const li = document.createElement('li');
        li.textContent = `${name}: ${clue}`;
        offClues.appendChild(li);
    }
    function nextClueTurn() {
        if (G.turn >= G.order.length) return startOffDiscussion();
        const p = G.players[G.order[G.turn]];
        offInfo.textContent = `Turno de ${p.name}: da tu pista (1 o 2 palabras).`;
        offClueSection.classList.remove('hidden');
        offClueInput.value = '';
        offClueInput.focus();
        setActions();
        offCountdown('clue-turn', TIMES.clue, () => {
            G.clues.push({ name: p.name, clue: '[No dio pista]' });
            addOffClue(p.name, '[No dio pista]');
            G.turn++;
            nextClueTurn();
        });
    }
    $('off-send-clue-btn').addEventListener('click', () => {
        if (!G || G.turn >= (G.order || []).length || offClueSection.classList.contains('hidden')) return;
        const clue = offClueInput.value.trim().replace(/\s+/g, ' ');
        const words = clue.split(' ').filter(Boolean);
        if (words.length < 1 || words.length > 2) return alert('Error del juego: Tu pista debe ser de 1 o 2 palabras.');
        const p = G.players[G.order[G.turn]];
        G.clues.push({ name: p.name, clue });
        addOffClue(p.name, clue);
        G.turn++;
        nextClueTurn();
    });
    offClueInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('off-send-clue-btn').click(); } });

    // 4) Discusión en persona (45s)
    function startOffDiscussion() {
        offClueSection.classList.add('hidden');
        offStatus.textContent = '¡Hora de discutir!';
        offInfo.textContent = '¡Discusión en curso! (45 segundos) Hablen en persona sobre las pistas.';
        setActions(button('Ir a votar', () => { stopOff(); startOffVoting(); }));
        offCountdown('discussion', TIMES.discussion, startOffVoting);
    }

    // 5) Votación secreta pasando el dispositivo
    function startOffVoting() {
        G.votes = {};
        G.voters = activeOff().map(p => p.id);
        G.voteIdx = 0;
        G.tie = null;
        offTimer.textContent = '';
        offStatus.textContent = '¡Es hora de votar!';
        offVotingTitle.textContent = 'Vota por el Impostor:';
        offTieInfo.textContent = '';
        nextVoter();
    }
    function nextVoter() {
        offVoting.classList.add('hidden');
        offVotingOptions.innerHTML = '';
        if (G.voteIdx >= G.voters.length) return countOffVotes();
        const voter = G.players[G.voters[G.voteIdx]];
        offInfo.textContent = `Pasale el dispositivo a ${voter.name} para que vote en secreto.`;
        setActions(button(`Soy ${voter.name}, votar`, () => {
            setActions();
            offInfo.textContent = G.tie ? `${voter.name}: hay un empate. Si lo deseas, cambia tu voto.` : `${voter.name}: vota por quién crees que es el impostor.`;
            offVoting.classList.remove('hidden');
            activeOff().forEach(p => {
                if (p.id === voter.id) return;
                offVotingOptions.appendChild(button(`${G.tie ? 'Cambiar voto a' : 'Votar a'} ${p.name}`, () => { G.votes[voter.id] = p.id; G.voteIdx++; nextVoter(); }));
            });
            if (G.tie) offVotingOptions.appendChild(button('Mantener mi voto', () => { G.voteIdx++; nextVoter(); }));
        }));
    }
    function countOffVotes() {
        const counts = {};
        Object.values(G.votes).forEach(id => { counts[id] = (counts[id] || 0) + 1; });
        let max = 0, cands = [];
        Object.entries(counts).forEach(([id, c]) => { id = Number(id); if (c > max) { max = c; cands = [id]; } else if (c === max) cands.push(id); });
        if (cands.length === 1) return offExpel(cands[0]);
        if (!G.tie) {
            // Desempate: todos pueden cambiar su voto una vez
            G.tie = cands;
            G.voters = activeOff().map(p => p.id);
            G.voteIdx = 0;
            offStatus.textContent = '¡Votación empatada!';
            offVotingTitle.textContent = '¡Empate en la votación! Cambia tu voto:';
            offTieInfo.textContent = `Candidatos empatados: ${cands.map(id => G.players[id].name).join(', ')}.`;
            return nextVoter();
        }
        // Igual que el original: si sigue el empate se expulsa al primero
        offExpel(cands.length ? cands[0] : G.tie[0]);
    }

    // 6) Resultados
    function offExpel(id) {
        const p = G.players[id];
        p.eliminated = true;
        offVoting.classList.add('hidden');
        setActions();
        offResults.classList.remove('hidden');
        offInfo.textContent = '';
        offStatus.textContent = 'Resultados de la votación:';
        let message = `El jugador expulsado es: <strong>${esc(p.name)}</strong>.`;
        const wasImpostor = id === G.impostor;
        if (wasImpostor) { message += '<br>¡Era el <strong>IMPOSTOR</strong>!'; offExpelled.style.color = 'lightgreen'; }
        else { message += '<br>¡No era el impostor!'; offExpelled.style.color = 'red'; }
        offExpelled.innerHTML = message;
        offEnd.innerHTML = '';
        const impName = G.players[G.impostor].name;
        if (wasImpostor) return endOffline('players', `¡El impostor era ${p.name}! ¡Los jugadores ganaron!`);
        if (activeOff().length <= 2) return endOffline('impostor', `¡El impostor ${impName} ha ganado!`);
        const cont = $('off-continue-btn');
        cont.classList.remove('hidden');
        cont.onclick = () => {
            cont.classList.add('hidden');
            offStatus.textContent = `El jugador expulsado ${p.name} NO era el impostor. ¡El juego continúa!`;
            startClueGiving();
            offStatus.textContent = `El jugador expulsado ${p.name} NO era el impostor. ¡El juego continúa!`;
        };
    }

    function endOffline(winner, message) {
        stopOff();
        offStatus.textContent = '¡Juego Terminado!';
        offEnd.innerHTML = `<strong>${esc(message)}</strong><br>El impostor era: ${esc(G.players[G.impostor].name)}<br>La palabra era: <strong>${esc(G.word)}</strong> (${esc(G.category)})`;
        offEnd.style.color = winner === 'players' ? 'lightgreen' : 'gold';
        $('off-back-lobby-btn').classList.remove('hidden');
        $('off-exit-btn').classList.remove('hidden');
    }
    $('off-back-lobby-btn').addEventListener('click', () => { resetOfflineUI(); renderOfflinePlayers(); showScreen(offlineSetup); });
    $('off-exit-btn').addEventListener('click', () => { resetOfflineUI(); G = null; showScreen(mainMenu); });

    // ---------------------------------------------------------------- INICIO
    showScreen(usernameScreen);
    if (pendingRoom) usernameInput.placeholder = `Elige tu nombre para entrar a la sala ${pendingRoom}`;
})();
