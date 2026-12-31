import { ArenaAudio } from '/overlay/audio.js';
import { ArenaEngine } from '/overlay/engine.js';

const stage = document.getElementById('stage');
const arenaCanvas = document.getElementById('arenaCanvas');
const hudCanvas = document.getElementById('hudCanvas');
const roundNumber = document.getElementById('roundNumber');
const timerValue = document.getElementById('timerValue');
const timerPill = document.getElementById('timerPill');
const aliveValue = document.getElementById('aliveValue');
const hofCards = document.getElementById('hofCards');
const contextBar = document.getElementById('contextBar');
const contextFill = document.getElementById('contextFill');
const contextLabel = document.getElementById('contextLabel');
const eventBanner = document.getElementById('eventBanner');
const cutinOverlay = document.getElementById('cutinOverlay');
const cutinAvatar = document.getElementById('cutinAvatar');
const cutinKicker = document.getElementById('cutinKicker');
const cutinTitle = document.getElementById('cutinTitle');
const cutinUser = document.getElementById('cutinUser');
const roundOverlay = document.getElementById('roundOverlay');
const overlayKicker = document.getElementById('overlayKicker');
const overlayAvatar = document.getElementById('overlayAvatar');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySub = document.getElementById('overlaySub');
const commentatorDock = document.getElementById('commentatorDock');
const subtitleText = document.getElementById('subtitleText');
const wsIndicator = document.getElementById('wsIndicator');
const audioUnlockBtn = document.getElementById('audioUnlockBtn');
const ctaChip = document.getElementById('ctaChip');
const ctaText = document.getElementById('ctaText');

const CTA_PROMPTS = [
  '🎩 Escribe !gorro para cambiar tu look secreto',
  '🎨 Escribe !color rosa o !color azul para pintar tu chibi',
  '💨 Escribe !dash o !salto para controlar a tu chibi',
  '❤️ Dale tap-tap para activar la Lluvia de Bonus',
  '👑 ¡Quien gane entra al Salón de la Fama!',
];
let ctaIndex = 0;
let happyHourActive = false;

function renderCtaChip() {
  if (!ctaChip || !ctaText) return;
  if (happyHourActive) {
    ctaChip.classList.add('happy-hour');
    ctaText.textContent = '✨ HORA FELIZ: ¡El próximo regalo abre Cofre Sorpresa!';
  } else {
    ctaChip.classList.remove('happy-hour');
    ctaText.textContent = CTA_PROMPTS[ctaIndex % CTA_PROMPTS.length];
  }
}

setInterval(() => {
  if (!happyHourActive) {
    ctaIndex = (ctaIndex + 1) % CTA_PROMPTS.length;
    renderCtaChip();
  }
}, 10000);
renderCtaChip();

function fitStage() {
  const scaleX = window.innerWidth / 1080;
  const scaleY = window.innerHeight / 1920;
  const scale = Math.min(scaleX, scaleY);
  stage.style.transform = `scale(${scale})`;
}
fitStage();
window.addEventListener('resize', fitStage);

const audio = new ArenaAudio();
audio.onSpeakingChange = (speaking, mood) => {
  commentatorDock.classList.toggle('speaking', speaking);
  commentatorDock.classList.toggle('apocalypse', speaking && mood === 'apocalypse');
};
audio.onBlocked = () => {
  audioUnlockBtn.classList.remove('hidden');
};
audioUnlockBtn.addEventListener('click', () => {
  audio.unlock();
  audioUnlockBtn.classList.add('hidden');
});
window.addEventListener(
  'pointerdown',
  () => {
    if (!audio.unlocked) {
      audio.unlock();
      audioUnlockBtn.classList.add('hidden');
    }
  },
  { once: true },
);

let bannerTimer = null;
function showBanner(text, apocalypse) {
  eventBanner.textContent = text;
  eventBanner.classList.remove('hidden', 'apocalypse');
  if (apocalypse) eventBanner.classList.add('apocalypse');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(
    () => {
      eventBanner.classList.add('hidden');
    },
    apocalypse ? 4500 : 2800,
  );
}

let cutinTimer = null;
let cutinHideTimer = null;
function showCutin(info) {
  if (!info || !cutinOverlay) return;
  if (cutinTimer) clearTimeout(cutinTimer);
  if (cutinHideTimer) clearTimeout(cutinHideTimer);

  cutinKicker.textContent = info.kicker || 'MOVIMIENTO ESPECIAL';
  cutinTitle.textContent = info.title || '¡ATAQUE!';
  cutinUser.textContent = info.user || '';

  if (info.avatarUrl) {
    cutinAvatar.style.backgroundImage = `url("${info.avatarUrl}")`;
    cutinAvatar.textContent = '';
  } else {
    cutinAvatar.style.backgroundImage = 'none';
    cutinAvatar.style.backgroundColor = info.color || '#ff8fab';
    cutinAvatar.textContent = info.initials || '⭐';
  }

  cutinOverlay.className = `cutin-overlay tier-${info.tier || 2}`;
  const durationMs = Math.max(1200, Math.round((info.duration || 1.8) * 1000));
  cutinTimer = setTimeout(() => {
    cutinOverlay.classList.add('exiting');
    cutinHideTimer = setTimeout(() => {
      cutinOverlay.className = 'cutin-overlay hidden';
    }, 300);
  }, durationMs);
}

function showRoundOverlay(info) {
  if (!info) {
    roundOverlay.classList.add('hidden');
    return;
  }
  overlayKicker.textContent = info.kicker || '';
  overlayTitle.textContent = info.title || '';
  overlaySub.textContent = info.sub || '';
  if (info.avatarUrl) {
    overlayAvatar.style.backgroundImage = `url("${info.avatarUrl}")`;
    overlayAvatar.textContent = '';
  } else {
    overlayAvatar.style.backgroundImage = 'none';
    overlayAvatar.style.backgroundColor = info.color || '#ff8fab';
    overlayAvatar.textContent = info.initials || '🏆';
  }
  roundOverlay.classList.remove('hidden');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) =>
    ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]),
  );
}

function renderLeaderboard(lb) {
  if (!lb || !Array.isArray(lb.winners)) return;
  const medals = ['🥇', '🥈', '🥉'];
  const cards = [];
  for (let i = 0; i < 3; i++) {
    const w = lb.winners[i];
    const name = w ? w.nickname : '---';
    const wins = w ? w.wins : 0;
    cards.push(
      `<div class="hof-card rank-${i + 1}">` +
        `<span class="hof-medal">${medals[i]}</span>` +
        `<span class="hof-name">${escapeHtml(name)}</span>` +
        `<span class="hof-wins">${wins}</span>` +
      `</div>`,
    );
  }
  hofCards.innerHTML = cards.join('');
}

let ws = null;
function sendTelemetry(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

let latestGoal = { likes: 0, target: 200, completedCount: 0 };

function renderContextBar(state) {
  if (!contextBar) return;
  const s = state || { mode: 'goal' };
  contextBar.className = `context-bar mode-${s.mode}`;
  if (s.mode === 'boss') {
    const pct = Math.max(0, Math.min(100, Math.round((s.hp / Math.max(1, s.maxHp)) * 100)));
    contextFill.style.width = `${pct}%`;
    contextLabel.textContent = `👑 REY SLIME MINISH — ${Math.max(0, Math.round(s.hp))} / ${s.maxHp} HP`;
  } else if (s.mode === 'teams') {
    const total = Math.max(1, s.sakura + s.cielo);
    const pct = Math.round((s.sakura / total) * 100);
    contextBar.style.background = `linear-gradient(90deg, #ff7aa2 0%, #ff7aa2 ${pct}%, #38bdf8 ${pct}%, #38bdf8 100%)`;
    contextLabel.textContent = `🌸 Sakura ${s.sakura}  vs  ${s.cielo} Cielo ☁️`;
  } else if (s.mode === 'vote') {
    contextBar.style.background = '';
    contextLabel.textContent = `🗳️ VOTA: [1] ❄️ Hielo (${s.votes['1']})  •  [2] 🌙 Gravedad (${s.votes['2']})  •  [3] 💣 Bombas (${s.votes['3']})`;
  } else {
    contextBar.style.background = '';
    const pct = Math.max(0, Math.min(100, Math.round((latestGoal.likes / Math.max(1, latestGoal.target)) * 100)));
    contextFill.style.width = `${pct}%`;
    contextLabel.textContent = `❤️ Meta del Chat: ${latestGoal.likes} / ${latestGoal.target} → ¡Lluvia de Bonus!`;
  }
}

const engine = new ArenaEngine(arenaCanvas, hudCanvas, audio, {
  onBanner: showBanner,
  onCutin: showCutin,
  onRoundOverlay: showRoundOverlay,
  onContextBar: renderContextBar,
  onTelemetry: sendTelemetry,
  onHud: ({ round, timeLeft, alive }) => {
    roundNumber.textContent = `#${round}`;
    timerValue.textContent = `${timeLeft}s`;
    aliveValue.textContent = String(alive);
    timerPill.classList.toggle('urgent', timeLeft <= 15 && alive > 1);
  },
});
engine.start();

const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';

function connectWs() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${window.location.host}/ws?role=overlay${isPreview ? '&preview=1' : ''}`);

  ws.addEventListener('open', () => {
    wsIndicator.classList.add('online');
  });

  ws.addEventListener('message', (evt) => {
    let msg;
    try {
      msg = JSON.parse(evt.data);
    } catch {
      return;
    }

    if (msg.type === 'init') {
      if (msg.status && msg.status.settings) {
        engine.applySettings(msg.status.settings);
        audio.setMusicEnabled(msg.status.settings.musicEnabled !== false);
      }
      if (msg.leaderboard) renderLeaderboard(msg.leaderboard);
      if (msg.goal) {
        latestGoal = msg.goal;
        renderContextBar({ mode: 'goal' });
      }
      if (typeof msg.happyHour === 'boolean') {
        happyHourActive = msg.happyHour;
        renderCtaChip();
      }
    } else if (msg.type === 'happy_hour') {
      happyHourActive = Boolean(msg.active);
      renderCtaChip();
    } else if (msg.type === 'leaderboard') {
      renderLeaderboard(msg.leaderboard);
    } else if (msg.type === 'settings') {
      engine.applySettings(msg.settings);
      audio.setMusicEnabled(msg.settings.musicEnabled !== false);
    } else if (msg.type === 'goal') {
      latestGoal = msg.goal;
      if (msg.triggered) {
        engine.triggerBonusRain();
      }
      engine.pushContextBar();
    } else if (msg.type === 'arena_action') {
      engine.handleAction(msg.action);
    } else if (msg.type === 'sim_chest') {
      engine.triggerChestForUser(msg.user, msg.progress);
    } else if (msg.type === 'force_mode') {
      engine.forceMode(msg.mode, msg.modifier);
    } else if (msg.type === 'commentary') {
      subtitleText.textContent = msg.commentary.text;
      audio.enqueueCommentary(msg.commentary);
    } else if (msg.type === 'reset_round') {
      engine.startRound(engine.round + 1);
    } else if (msg.type === 'set_theme') {
      engine.setTheme(msg.theme, 30);
    }
  });

  ws.addEventListener('close', () => {
    wsIndicator.classList.remove('online');
    setTimeout(connectWs, 2000);
  });

  ws.addEventListener('error', () => {
    wsIndicator.classList.remove('online');
  });
}

connectWs();
