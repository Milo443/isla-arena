(function () {
  const serverBadge = document.getElementById('serverBadge');
  const ttStatusPill = document.getElementById('ttStatusPill');
  const ttUsername = document.getElementById('ttUsername');
  const ttConnectBtn = document.getElementById('ttConnectBtn');
  const ttDisconnectBtn = document.getElementById('ttDisconnectBtn');
  const ttErrorMsg = document.getElementById('ttErrorMsg');

  const metricViewers = document.getElementById('metricViewers');
  const metricRounds = document.getElementById('metricRounds');
  const metricGifts = document.getElementById('metricGifts');
  const metricCoins = document.getElementById('metricCoins');

  const simUserInput = document.getElementById('simUserInput');
  const simRandomUser = document.getElementById('simRandomUser');
  const autoDemoToggle = document.getElementById('autoDemoToggle');

  const botsEnabled = document.getElementById('botsEnabled');
  const aiEnabled = document.getElementById('aiEnabled');
  const ttsEnabled = document.getElementById('ttsEnabled');
  const musicEnabled = document.getElementById('musicEnabled');
  const simChestBtn = document.getElementById('simChestBtn');
  const simJoinBtn = document.getElementById('simJoinBtn');
  const happyHourBtn = document.getElementById('happyHourBtn');
  const geminiBadge = document.getElementById('geminiBadge');
  const arenaMiniStatus = document.getElementById('arenaMiniStatus');

  const resetRoundBtn = document.getElementById('resetRoundBtn');
  const testVoiceBtn = document.getElementById('testVoiceBtn');
  const resetLbBtn = document.getElementById('resetLbBtn');
  const obsUrlInput = document.getElementById('obsUrlInput');
  const copyObsBtn = document.getElementById('copyObsBtn');
  const eventLog = document.getElementById('eventLog');
  const overlayFrame = document.getElementById('overlayFrame');
  const reloadPreviewBtn = document.getElementById('reloadPreviewBtn');

  obsUrlInput.value = `${window.location.origin}/overlay`;

  const DEMO_USERS = [
    'SofiMX',
    'MateoLive',
    'ValenPRO',
    'DiegoGamer',
    'CamiNeon',
    'LucasRD',
    'NatiFlow',
    'SantiTurbo',
    'FerStar',
    'AnaPixel',
  ];
  const DEMO_COMMENTS = [
    '¡Vamos que gano!',
    '¡Empujen al líder!',
    'Aquí desde Colombia 🔥',
    'Saludo desde México',
    '¡No me saquen!',
    '¡GG buena ronda!',
    '¡Cuidado con la lava!',
  ];

  let ws = null;
  let demoTimer = null;

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function pickSimUser() {
    if (simRandomUser.checked) {
      const name = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
      return {
        userId: `sim_${name.toLowerCase()}`,
        username: name.toLowerCase(),
        nickname: name,
        avatarUrl: '',
      };
    }
    const raw = (simUserInput.value || 'Jugador').trim();
    return {
      userId: `sim_${raw.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'player'}`,
      username: raw.toLowerCase(),
      nickname: raw,
      avatarUrl: '',
    };
  }

  function updateStatus(status) {
    if (!status) return;

    const tt = status.tiktok;
    if (tt) {
      const map = {
        disconnected: ['Desconectado', 'offline'],
        connecting: ['Conectando...', 'pending'],
        connected: [`En vivo: @${tt.username}`, 'online'],
        reconnecting: [`Reconectando (${tt.reconnectAttempt})`, 'pending'],
        error: ['Error', 'error'],
      };
      const [label, cls] = map[tt.status] || ['Desconectado', 'offline'];
      ttStatusPill.textContent = label;
      ttStatusPill.className = `status-pill ${cls}`;
      metricViewers.textContent = String(tt.viewerCount || 0);
      if (tt.lastError) {
        ttErrorMsg.textContent = tt.lastError;
        ttErrorMsg.classList.remove('hidden');
      } else {
        ttErrorMsg.classList.add('hidden');
      }
      if (tt.username && !ttUsername.value) {
        ttUsername.value = tt.username;
      }
    }

    if (status.settings) {
      botsEnabled.checked = Boolean(status.settings.botsEnabled);
      aiEnabled.checked = Boolean(status.settings.aiEnabled);
      ttsEnabled.checked = Boolean(status.settings.ttsEnabled);
      if (musicEnabled) musicEnabled.checked = status.settings.musicEnabled !== false;
    }
    if (happyHourBtn && typeof status.happyHour === 'boolean') {
      happyHourBtn.textContent = status.happyHour ? '✨ Hora Feliz ACTIVA (Apagar)' : '✨ Activar Hora Feliz';
      happyHourBtn.classList.toggle('btn-primary', status.happyHour);
      happyHourBtn.classList.toggle('btn-t2', !status.happyHour);
    }

    geminiBadge.textContent = status.aiConfigured
      ? `${status.aiProvider === 'nvidia' ? 'NVIDIA' : 'Gemini'}: ${status.aiModel}`
      : 'Plantillas ES (Sin API Key)';

    if (status.arena) {
      arenaMiniStatus.textContent =
        `Ronda #${status.arena.round} • ${status.arena.aliveCount} vivos • ${status.arena.timeLeftSec}s`;
    }
  }

  function updateLeaderboard(lb) {
    if (!lb) return;
    metricRounds.textContent = String(lb.totalRounds || 0);
    metricGifts.textContent = String(lb.totalGifts || 0);
    metricCoins.textContent = String(lb.totalCoins || 0);
  }

  function prependLog(entry) {
    if (!entry) return;
    const item = document.createElement('div');
    item.className = `log-item ${entry.kind || 'system'}`;
    const time = new Date(entry.timestamp || Date.now()).toLocaleTimeString('es-MX', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const tSpan = document.createElement('span');
    tSpan.className = 'log-time';
    tSpan.textContent = time;

    const lSpan = document.createElement('span');
    lSpan.className = 'log-label';
    lSpan.textContent = entry.label || '';

    const dSpan = document.createElement('span');
    dSpan.className = 'log-detail';
    dSpan.textContent = entry.detail || '';

    item.append(tSpan, lSpan, dSpan);
    eventLog.prepend(item);

    while (eventLog.children.length > 60) {
      eventLog.removeChild(eventLog.lastChild);
    }
  }

  // TikTok connect/disconnect
  ttConnectBtn.addEventListener('click', () => {
    const username = ttUsername.value.trim().replace(/^@+/, '');
    if (!username) {
      ttErrorMsg.textContent = 'Escribe un @usuario de TikTok Live.';
      ttErrorMsg.classList.remove('hidden');
      return;
    }
    send({ type: 'connect_tiktok', username });
  });

  ttDisconnectBtn.addEventListener('click', () => {
    send({ type: 'disconnect_tiktok' });
  });

  // Sim buttons
  document.querySelectorAll('[data-sim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-sim');
      const user = pickSimUser();
      if (kind === 'chat') {
        const text = DEMO_COMMENTS[Math.floor(Math.random() * DEMO_COMMENTS.length)];
        send({ type: 'sim_chat', user, text });
      } else if (kind === 'like') {
        send({ type: 'sim_like', user, count: 10 });
      } else if (kind === 'follow') {
        send({ type: 'sim_follow', user });
      }
    });
  });

  document.querySelectorAll('[data-gift]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const coins = Number(btn.getAttribute('data-gift') || 1);
      const giftName = btn.getAttribute('data-name') || 'Rosa';
      const user = pickSimUser();
      send({ type: 'sim_gift', user, coins, giftName, repeatCount: 1 });
    });
  });

  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.getAttribute('data-theme');
      if (theme) send({ type: 'set_theme', theme });
    });
  });

  document.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.getAttribute('data-cmd');
      if (text) send({ type: 'sim_chat', user: pickSimUser(), text });
    });
  });

  if (simChestBtn) {
    simChestBtn.addEventListener('click', () => {
      send({ type: 'sim_chest', user: pickSimUser() });
    });
  }

  if (simJoinBtn) {
    simJoinBtn.addEventListener('click', () => {
      send({ type: 'sim_join', user: pickSimUser() });
    });
  }

  if (happyHourBtn) {
    happyHourBtn.addEventListener('click', () => {
      send({ type: 'toggle_happy_hour' });
    });
  }

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      const modifier = btn.getAttribute('data-mod') || 'none';
      if (mode) send({ type: 'force_mode', mode, modifier });
    });
  });

  // Auto-Demo
  function scheduleDemoTick() {
    if (!autoDemoToggle.checked) return;
    const delay = 2000 + Math.random() * 2600;
    demoTimer = setTimeout(() => {
      if (!autoDemoToggle.checked) return;
      const user = {
        userId: `demo_${DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)].toLowerCase()}`,
        username: 'demo',
        nickname: DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)],
        avatarUrl: '',
      };
      const roll = Math.random();
      if (roll < 0.35) {
        const text = DEMO_COMMENTS[Math.floor(Math.random() * DEMO_COMMENTS.length)];
        send({ type: 'sim_chat', user, text });
      } else if (roll < 0.55) {
        send({ type: 'sim_like', user, count: 10 });
      } else if (roll < 0.78) {
        send({ type: 'sim_gift', user, coins: 1, giftName: 'Rosa', repeatCount: 1 });
      } else if (roll < 0.91) {
        send({ type: 'sim_gift', user, coins: 10, giftName: 'Helado Turbo', repeatCount: 1 });
      } else if (roll < 0.97) {
        send({ type: 'sim_gift', user, coins: 50, giftName: 'Dona Suprema', repeatCount: 1 });
      } else {
        send({ type: 'sim_gift', user, coins: 500, giftName: 'Galaxia Apocalipsis', repeatCount: 1 });
      }
      scheduleDemoTick();
    }, delay);
  }

  autoDemoToggle.addEventListener('change', () => {
    if (demoTimer) {
      clearTimeout(demoTimer);
      demoTimer = null;
    }
    if (autoDemoToggle.checked) {
      scheduleDemoTick();
    }
  });

  // Settings toggles
  function pushSettings() {
    send({
      type: 'update_settings',
      settings: {
        botsEnabled: botsEnabled.checked,
        aiEnabled: aiEnabled.checked,
        ttsEnabled: ttsEnabled.checked,
        musicEnabled: musicEnabled ? musicEnabled.checked : true,
      },
    });
  }
  botsEnabled.addEventListener('change', pushSettings);
  aiEnabled.addEventListener('change', pushSettings);
  ttsEnabled.addEventListener('change', pushSettings);
  if (musicEnabled) musicEnabled.addEventListener('change', pushSettings);

  resetRoundBtn.addEventListener('click', () => send({ type: 'reset_round' }));
  testVoiceBtn.addEventListener('click', () => {
    send({
      type: 'test_voice',
      text: '¡Atención chat! El narrador de La Arena está listo y con el micrófono encendido.',
    });
  });
  resetLbBtn.addEventListener('click', () => {
    if (window.confirm('¿Reiniciar el Salón de la Fama y contadores?')) {
      send({ type: 'reset_leaderboard' });
    }
  });

  copyObsBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(obsUrlInput.value);
      copyObsBtn.textContent = '¡Copiado!';
      setTimeout(() => { copyObsBtn.textContent = 'Copiar URL OBS'; }, 1600);
    } catch {
      obsUrlInput.select();
    }
  });

  reloadPreviewBtn.addEventListener('click', () => {
    overlayFrame.src = overlayFrame.src;
  });

  function connectWs() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${window.location.host}/ws?role=admin`);

    ws.addEventListener('open', () => {
      serverBadge.textContent = 'WS Conectado';
      serverBadge.className = 'status-pill online';
    });

    ws.addEventListener('message', (evt) => {
      let msg;
      try {
        msg = JSON.parse(evt.data);
      } catch {
        return;
      }
      if (msg.type === 'init') {
        updateStatus(msg.status);
        updateLeaderboard(msg.leaderboard);
        eventLog.innerHTML = '';
        if (Array.isArray(msg.logs)) {
          msg.logs.forEach(prependLog);
        }
      } else if (msg.type === 'status') {
        updateStatus(msg.status);
      } else if (msg.type === 'leaderboard') {
        updateLeaderboard(msg.leaderboard);
      } else if (msg.type === 'log') {
        prependLog(msg.entry);
      }
    });

    ws.addEventListener('close', () => {
      serverBadge.textContent = 'WS Desconectado';
      serverBadge.className = 'status-pill error';
      setTimeout(connectWs, 2000);
    });
  }

  connectWs();
})();
