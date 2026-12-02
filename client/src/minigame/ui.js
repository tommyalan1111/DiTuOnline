import { api } from '../api.js';
import { IS_NATIVE } from '../config.js';
import { showInterstitial, showRewarded, syncAdBanner } from '../ads.js';
import { COIN_TYPES, COINS_PER_COLOR, boardFromLevel, isLegal, isWin } from './coinSort.js';
import { $ } from '../ui/dom.js';

const BASE_REWARD = 10;
const LEVEL_KEY = 'ditu.mini.level';

let opts = null;
let state = null;
let bound = false;

function clone(cols) {
  return cols.map((c) => c.slice());
}

function shake(el) {
  el.classList.remove('is-shake');
  void el.offsetWidth;
  el.classList.add('is-shake');
  setTimeout(() => el.classList.remove('is-shake'), 320);
}

function updateMerit(merit) {
  if (typeof merit !== 'number') return;
  $('#mini-merit').textContent = merit;
  opts?.onMerit?.(merit);
}

function note(text) {
  const el = $('#mini-note');
  el.textContent = text || '';
  el.hidden = !text;
}

function render() {
  const board = $('#mini-board');
  board.innerHTML = '';
  board.style.setProperty('--cols', state.board.columns.length);

  state.board.columns.forEach((col, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'mini-col';
    if (state.selected === i) el.classList.add('is-selected');
    el.dataset.col = String(i);
    el.setAttribute('aria-label', `Cột ${i + 1}`);

    col.forEach((color) => {
      const t = COIN_TYPES[color];
      const coin = document.createElement('span');
      coin.className = 'mini-coin';
      coin.style.setProperty('--coin', t.color);
      coin.style.setProperty('--coin-dark', t.dark);
      coin.style.setProperty('--coin-light', t.light);
      coin.textContent = t.value;
      el.appendChild(coin);
    });

    el.addEventListener('click', () => onColumn(i));
    board.appendChild(el);
  });

  $('#mini-moves').textContent = `${state.moves} nước`;
}

function onColumn(i) {
  if (!state || state.busy || state.won) return;

  if (state.selected === null) {
    if (!state.board.columns[i].length) return;
    state.selected = i;
    render();
    return;
  }

  if (state.selected === i) {
    state.selected = null;
    render();
    return;
  }

  if (isLegal(state.board.columns, state.selected, i)) {
    state.history.push({ cols: clone(state.board.columns), moves: state.moves });
    state.board.columns[i].push(state.board.columns[state.selected].pop());
    state.selected = null;
    state.moves += 1;
    render();

    if (isWin(state.board.columns)) finishWin();
    return;
  }

  // nước không hợp lệ: chọn sang cột khác (nếu có xu) hoặc rung báo lỗi
  const col = $('.mini-col[data-col="' + i + '"]');
  if (col) shake(col);
  if (state.board.columns[i].length) {
    state.selected = i;
    render();
  }
}

function newLevel(level) {
  state.level = level;
  state.board = boardFromLevel(level);
  state.selected = null;
  state.moves = 0;
  state.history = [];
  state.won = false;
  state.busy = false;
  state.claim = { gained: 0, merit: null };

  $('#mini-sub').textContent = `Màn ${level}`;
  $('#mini-win').hidden = true;
  $('#mini-win-level').textContent = String(level);
  $('#mini-reward').textContent = '0';
  $('#mini-x2').hidden = !IS_NATIVE;
  $('#mini-x2').disabled = false;
  $('#mini-next').disabled = false;
  note('');
  render();
}

async function grant(units) {
  const res = await api('/api/merit/minigame', {
    method: 'POST',
    body: { units },
    auth: true,
  });
  return res;
}

async function finishWin() {
  state.won = true;
  state.busy = true;

  $('#mini-win').hidden = false;

  try {
    const res = await grant(1);
    state.claim.gained = res.gained || 0;
    state.claim.merit = res.merit;
    updateMerit(res.merit);
    $('#mini-reward').textContent = String(state.claim.gained);
    if (res.capped && res.gained === 0) {
      note('Hôm nay bạn đã nhận đủ công đức từ mini game. Mai chơi tiếp nhé!');
    } else if (res.capped) {
      note('Đã gần chạm giới hạn công đức hôm nay.');
    }
  } catch (err) {
    note(err?.message || 'Không kết nối được máy chủ — chưa cộng công đức.');
  }

  state.busy = false;
}

function closeWin() {
  $('#mini-win').hidden = true;
}

function bind() {
  if (bound) return;
  bound = true;

  $('#mini-close').addEventListener('click', closeMiniGame);

  $('#mini-undo').addEventListener('click', () => {
    if (!state || state.busy || state.won) return;
    const prev = state.history.pop();
    if (!prev) return;
    state.board.columns = prev.cols;
    state.moves = prev.moves;
    state.selected = null;
    render();
  });

  $('#mini-restart').addEventListener('click', () => {
    if (!state || state.busy) return;
    newLevel(state.level);
  });

  $('#mini-x2').addEventListener('click', async () => {
    if (!state || state.busy || !IS_NATIVE) return;
    state.busy = true;
    $('#mini-x2').disabled = true;

    const rewarded = await showRewarded();
    if (rewarded) {
      try {
        const res = await grant(1);
        state.claim.gained += res.gained || 0;
        state.claim.merit = res.merit;
        updateMerit(res.merit);
        $('#mini-reward').textContent = String(state.claim.gained);
        if (res.gained === 0) {
          note('Đã đạt giới hạn công đức hôm nay.');
        }
      } catch (err) {
        note(err?.message || 'Chưa cộng được công đức, thử lại sau.');
        $('#mini-x2').disabled = false;
      }
    } else {
      note('Chưa xem xong quảng cáo nên chưa nhận x2.');
      $('#mini-x2').disabled = false;
    }

    state.busy = false;
  });

  $('#mini-next').addEventListener('click', async () => {
    if (!state || state.busy) return;
    state.busy = true;
    $('#mini-next').disabled = true;

    // interstitial: mỗi màn một lần, chỉ trên app
    if (IS_NATIVE) await showInterstitial();

    const next = state.level + 1;
    localStorage.setItem(LEVEL_KEY, String(next));
    newLevel(next);
  });
}

export function openMiniGame(options) {
  opts = options;
  bind();

  const saved = Number(localStorage.getItem(LEVEL_KEY) || 1);
  const level = Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 1;

  state = {
    level,
    board: null,
    selected: null,
    moves: 0,
    history: [],
    won: false,
    busy: false,
    claim: { gained: 0, merit: null },
  };

  $('#mini-overlay').hidden = false;
  $('#mini-merit').textContent = String(options.merit ?? 0);
  newLevel(level);
  syncAdBanner('minigame');

  if (new URLSearchParams(location.search).has('debug')) {
    window.__mini = {
      get state() {
        return state;
      },
      autoWin() {
        const colors = state.board.colors;
        state.board.columns = [];
        for (let c = 0; c < colors; c++) {
          state.board.columns.push(Array.from({ length: COINS_PER_COLOR }, () => c));
        }
        state.board.columns.push([], []);
        state.selected = null;
        render();
        finishWin();
      },
    };
  }
}

export function closeMiniGame() {
  if (!state) return;
  const overlay = $('#mini-overlay');
  if (overlay.hidden) return;
  overlay.hidden = true;
  state = null;
  window.__mini = undefined;
  syncAdBanner('game');
  opts?.onClose?.();
}

/** Dùng cho nút "Màn mới" bên ngoài (nếu cần). */
export function isMiniGameOpen() {
  return Boolean(state);
}
