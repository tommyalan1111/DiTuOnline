const native = Boolean(window.Capacitor?.isNativePlatform?.());

/**
 * Máy chủ production của app Android.
 * Người chơi không nhìn thấy và không cần nhập địa chỉ này.
 */
const PROD_SERVER = 'https://reel-studio.tail46ff8e.ts.net';

const envServer = import.meta.env.VITE_DEFAULT_SERVER || '';
const savedServer = localStorage.getItem('ditu.server.v2') || '';

export const IS_NATIVE = native;

/**
 * Chỉ bật khi build kèm VITE_SHOW_SERVER=1 (dùng để dev/debug).
 * Mặc định ẩn hoàn toàn khỏi người chơi.
 */
export const SHOW_SERVER_EDITOR = import.meta.env.VITE_SHOW_SERVER === '1';

function normalize(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export const SERVER_URL = native
  ? normalize(savedServer || envServer || PROD_SERVER)
  : normalize(savedServer || '');

export function setServerUrl(url) {
  const v = normalize(url);
  if (v) localStorage.setItem('ditu.server.v2', v);
  else localStorage.removeItem('ditu.server.v2');
}

export function serverLabel() {
  if (!IS_NATIVE) return window.location.host;
  return SERVER_URL.replace(/^https?:\/\//, '');
}

export const APP_VERSION = '1.0.0';

// Thông tin hòm công đức
// Đổi số này nếu muốn dùng ví khác.
export const MOMO_NUMBER = '0902821105';
export const MOMO_NAME = 'Đi Tu Online';
