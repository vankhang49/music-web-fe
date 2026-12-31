/**
 * Bộ phát chung cho mọi nguồn nhạc. Mọi adapter có cùng interface:
 *   kind, play(): Promise, pause(), seek(giây), setVolume(0..1), getCurrentTime(), getDuration() (0 nếu chưa biết),
 *   isPaused(), on("timeupdate"|"loadedmetadata"|"ended"|"play"|"pause"|"error", fn) → hàm huỷ đăng ký.
 */

export const sourceKindOf = (song) => (song?.source === "YOUTUBE" ? "youtube" : "audio");

// "loadedmetadata" nghĩa là "thông tin bài đã đổi": gồm cả đổi thời lượng và gỡ nguồn.
const DOM_EVENTS = { loadedmetadata: ["loadedmetadata", "durationchange", "emptied"] };

export function createAudioAdapter(audioEl) {
  return {
    kind: "audio",
    play: () => new Promise((resolve) => resolve(audioEl.play())),
    pause: () => audioEl.pause(),
    seek: (sec) => {
      audioEl.currentTime = sec;
    },
    setVolume: (v) => {
      audioEl.volume = Math.min(1, Math.max(0, v));
    },
    getCurrentTime: () => audioEl.currentTime || 0,
    getDuration: () => (Number.isFinite(audioEl.duration) ? audioEl.duration : 0),
    isPaused: () => audioEl.paused,
    on: (event, fn) => {
      // Hết bài thì trình duyệt bắn "pause" ngay trước "ended": không coi đó là người dùng tạm dừng.
      const handler = event === "pause" ? (e) => !audioEl.ended && fn(e) : (e) => fn(e);
      const types = DOM_EVENTS[event] || [event];
      types.forEach((t) => audioEl.addEventListener(t, handler));
      return () => types.forEach((t) => audioEl.removeEventListener(t, handler));
    },
  };
}
