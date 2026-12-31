import { useSyncExternalStore } from "react";

// Cùng khóa và cùng dạng dữ liệu lvq đã dùng, để người dùng cũ giữ được cài đặt.
export const PLAYER_STATE_KEY = "audioPlayerState";
const DEFAULTS = { random: false, loop: 0, volume: 1, previousVolume: 1 };

const isVolume = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;

// Dữ liệu trong localStorage có thể bị sửa tay hoặc hỏng: trường nào sai kiểu/miền thì dùng mặc định,
// tránh gán audio.volume một giá trị làm trình duyệt ném lỗi khi render.
function sanitize(s) {
  const o = s && typeof s === "object" && !Array.isArray(s) ? s : {};
  return {
    random: typeof o.random === "boolean" ? o.random : DEFAULTS.random,
    loop: [0, 1, 2].includes(o.loop) ? o.loop : DEFAULTS.loop,
    volume: isVolume(o.volume) ? o.volume : DEFAULTS.volume,
    previousVolume: isVolume(o.previousVolume) ? o.previousVolume : DEFAULTS.previousVolume,
  };
}

function read() {
  try {
    const raw = localStorage.getItem(PLAYER_STATE_KEY);
    if (raw) return sanitize(JSON.parse(raw));
  } catch (e) {
    console.error("Error parsing audioPlayerState from localStorage:", e);
  }
  return { ...DEFAULTS };
}

// Kho dùng chung để AudioEngine, MiniPlayer và PlayMusicFooter thấy cùng một trạng thái.
let state = null;
const listeners = new Set();

const getSnapshot = () => {
  if (state === null) state = read();
  return state;
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    // Không còn ai dùng thì lần mount sau đọc lại từ localStorage.
    if (listeners.size === 0) state = null;
  };
};

function update(patch) {
  const prev = getSnapshot();
  const next = { ...prev, ...(typeof patch === "function" ? patch(prev) : patch) };
  state = next;
  try {
    localStorage.setItem(PLAYER_STATE_KEY, JSON.stringify(next));
  } catch (e) {
    /* localStorage đầy hoặc bị chặn: vẫn giữ trạng thái trong bộ nhớ */
  }
  listeners.forEach((fn) => fn());
}

const setRandom = (random) => update({ random: Boolean(random) });
const setLoop = (loop) => {
  if ([0, 1, 2].includes(loop)) update({ loop });
};
const setVolume = (volume) => {
  const v = Number(volume);
  if (typeof volume !== "number" || !Number.isFinite(v)) return;
  update({ volume: Math.min(1, Math.max(0, v)) });
};
// Giống nút tắt tiếng của lvq AudioToolbar.
const toggleMute = () =>
  update((s) => ({
    volume: s.volume === 0 ? (s.previousVolume !== null ? s.previousVolume : 1) : 0,
    previousVolume: s.volume === 0 ? s.previousVolume : s.volume,
  }));

export function usePlayerSettings() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { ...s, setRandom, setLoop, setVolume, toggleMute };
}
