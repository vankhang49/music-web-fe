import { useSyncExternalStore } from "react";

// Cùng khóa và cùng dạng dữ liệu lvq đã dùng, để người dùng cũ giữ được cài đặt.
export const PLAYER_STATE_KEY = "audioPlayerState";
const DEFAULTS = { random: false, loop: 0, volume: 1, previousVolume: 1 };

function read() {
  try {
    const raw = localStorage.getItem(PLAYER_STATE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        random: s?.random ?? DEFAULTS.random,
        loop: s?.loop ?? DEFAULTS.loop,
        volume: s?.volume ?? DEFAULTS.volume,
        previousVolume: s?.previousVolume ?? DEFAULTS.previousVolume,
      };
    }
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
const setLoop = (loop) => update({ loop });
const setVolume = (volume) => update({ volume });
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
