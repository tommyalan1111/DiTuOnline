/**
 * Logic "Xếp tiền cho chùa" — kiểu ball sort.
 * Mỗi cột là một chồng xu; chỉ chuyển được xu trên cùng sang cột trống
 * hoặc cột có xu trên cùng cùng màu. Thắng khi mỗi cột chỉ còn một màu.
 */

export const COIN_TYPES = [
  { value: '1', color: '#e0533d', dark: '#ad3929', light: '#f07a63' },
  { value: '2', color: '#efa13a', dark: '#bd7a1e', light: '#f7bb6a' },
  { value: '5', color: '#3f8fd2', dark: '#2a6aa3', light: '#6fb0e8' },
  { value: '10', color: '#8e6bc9', dark: '#6a4aa5', light: '#b194e0' },
  { value: '20', color: '#4fae72', dark: '#36894f', light: '#7bcb97' },
  { value: '50', color: '#d9bd4f', dark: '#a98d2b', light: '#e9d479' },
];

export const COINS_PER_COLOR = 4;
export const MAX_COLUMN = COINS_PER_COLOR;

function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Số màu theo màn: 3,3,4,4,5,5,6... (tối đa 6). */
export function colorsForLevel(level) {
  return Math.min(COIN_TYPES.length, 3 + Math.floor((Math.max(1, level) - 1) / 2));
}

export function boardFromLevel(level, rng = Math.random) {
  const colors = colorsForLevel(level);
  const empties = 2;
  const columns = colors + empties;

  for (let attempt = 0; attempt < 30; attempt++) {
    const pool = [];
    for (let c = 0; c < colors; c++) for (let i = 0; i < COINS_PER_COLOR; i++) pool.push(c);
    shuffle(pool, rng);

    const cols = [];
    for (let c = 0; c < colors; c++) cols.push(pool.slice(c * COINS_PER_COLOR, (c + 1) * COINS_PER_COLOR));
    for (let c = 0; c < empties; c++) cols.push([]);

    // tránh màn mở đầu đã có cột hoàn chỉnh
    if (cols.some((col) => col.length === COINS_PER_COLOR && col.every((v) => v === col[0]))) continue;
    if (!isSolvable(cols)) continue;
    return { level, colors, columns: cols };
  }

  // fallback hiếm: chia tuần tự rồi để người chơi bấm "Màn mới"
  const cols = [];
  for (let c = 0; c < colors; c++) cols.push(Array.from({ length: COINS_PER_COLOR }, () => c));
  for (let c = 0; c < empties; c++) cols.push([]);
  return { level, colors, columns: cols };
}

export function isLegal(cols, from, to) {
  if (from === to) return false;
  const a = cols[from];
  const b = cols[to];
  if (!a || !b) return false;
  if (!a.length) return false;
  if (b.length >= MAX_COLUMN) return false;
  if (!b.length) return true;
  return a[a.length - 1] === b[b.length - 1];
}

export function applyMove(cols, from, to) {
  if (!isLegal(cols, from, to)) return false;
  cols[to].push(cols[from].pop());
  return true;
}

export function isWin(cols) {
  return cols.every(
    (col) => col.length === 0 || (col.length === COINS_PER_COLOR && col.every((v) => v === col[0])),
  );
}

/** Sinh danh sách nước đi hợp lý (bỏ nước vô nghĩa để solver chạy nhanh). */
function nextStates(cols) {
  const out = [];
  const uniform = cols.map((c) => c.length > 0 && c.every((v) => v === c[0]));

  for (let from = 0; from < cols.length; from++) {
    if (!cols[from].length) continue;
    // cột đã đồng màu: chỉ cần chuyển nếu còn cột trống (giải phóng cột)
    if (uniform[from] && cols[from].length === COINS_PER_COLOR) continue;

    for (let to = 0; to < cols.length; to++) {
      if (!isLegal(cols, from, to)) continue;
      if (uniform[from] && cols[to].length === 0) continue; // dời cả cột đồng màu sang cột trống là vô nghĩa

      const next = cols.map((c) => c.slice());
      next[to].push(next[from].pop());
      out.push(next);
    }
  }
  return out;
}

export function isSolvable(cols, nodeCap = 120000) {
  const seen = new Set();
  const key = (state) => state.map((c) => c.join('')).sort().join('|');
  const stack = [cols.map((c) => c.slice())];
  seen.add(key(cols));
  let nodes = 0;

  while (stack.length) {
    const state = stack.pop();
    if (++nodes > nodeCap) return true; // quá lớn: coi như giải được, tránh treo máy
    if (isWin(state)) return true;
    for (const next of nextStates(state)) {
      const k = key(next);
      if (seen.has(k)) continue;
      seen.add(k);
      stack.push(next);
    }
  }
  return false;
}
