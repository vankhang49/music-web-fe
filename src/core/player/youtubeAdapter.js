/**
 * Bộ phát YouTube theo cùng interface adapter (xem adapters.js), bọc một YT.Player.
 * YT.Player chỉ báo trạng thái qua callback truyền lúc khởi tạo, nên nơi tạo player phải
 * chuyển tiếp: onStateChange → handleStateChange(e.data), onError → handleError(e.data).
 */

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
// 2: tham số sai, 5: lỗi HTML5, 100: không tìm thấy, 101/150: chủ video không cho nhúng.
export const YT_ERROR_CODES = [2, 5, 100, 101, 150];
export const PLAY_TIMEOUT_MS = 4000;

const namedError = (name, message) => Object.assign(new Error(message), { name });

export function createYouTubeAdapter(yt, { pollMs = 250 } = {}) {
  const listeners = {};
  let state = -1;
  let pending = []; // các play() đang chờ trạng thái PLAYING
  let timer = null;
  let lastDuration = 0;
  // Đã cueVideoById nhưng video chưa nạp xong (chưa tới CUED). Gọi playVideo lúc này thì YouTube báo lỗi 2,
  // nên play() phải chờ CUED rồi mới gọi.
  let cueing = false;

  const emit = (event, payload) => listeners[event]?.forEach((fn) => fn(payload));
  const call = (name, ...args) => (typeof yt?.[name] === "function" ? yt[name](...args) : undefined);

  const getCurrentTime = () => Number(call("getCurrentTime")) || 0;
  const getDuration = () => {
    const d = Number(call("getDuration"));
    return Number.isFinite(d) && d > 0 ? d : 0;
  };

  const settle = (error) => {
    const list = pending;
    pending = [];
    list.forEach((p) => {
      clearTimeout(p.timer);
      if (error) p.reject(error);
      else p.resolve();
    });
  };

  const armTimeout = (p) => {
    clearTimeout(p.timer);
    p.timer = setTimeout(() => {
      pending = pending.filter((x) => x !== p);
      p.reject(namedError("NotAllowedError", "YouTube không phát được"));
    }, PLAY_TIMEOUT_MS);
  };

  // YouTube không có sự kiện tiến độ: hỏi định kỳ khi có người nghe.
  const poll = () => {
    const d = getDuration();
    if (d !== lastDuration) {
      lastDuration = d;
      emit("loadedmetadata");
    }
    if (state === YT_STATE.PLAYING) emit("timeupdate");
  };
  const syncPolling = () => {
    const needed = (listeners.timeupdate?.size || 0) + (listeners.loadedmetadata?.size || 0) > 0;
    if (needed && !timer) timer = setInterval(poll, pollMs);
    else if (!needed && timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  return {
    kind: "youtube",
    play: () => {
      if (state === YT_STATE.PLAYING) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const p = { resolve, reject, timer: null };
        pending.push(p);
        armTimeout(p);
        if (cueing) return; // handleStateChange(CUED) sẽ gọi playVideo.
        // Player giả/thật có thể báo PLAYING đồng bộ ngay trong playVideo().
        call("playVideo");
      });
    },
    pause: () => {
      settle(namedError("AbortError", "play() bị ngắt bởi pause()"));
      call("pauseVideo");
    },
    seek: (sec) => call("seekTo", sec, true),
    setVolume: (v) => call("setVolume", Math.round(Math.min(1, Math.max(0, Number(v) || 0)) * 100)),
    getCurrentTime,
    getDuration,
    isPaused: () => state !== YT_STATE.PLAYING && state !== YT_STATE.BUFFERING,
    on: (event, fn) => {
      (listeners[event] ||= new Set()).add(fn);
      syncPolling();
      return () => {
        listeners[event]?.delete(fn);
        syncPolling();
      };
    },

    /** Riêng YouTube: nạp video; đang phát thì phát luôn, không thì chỉ chuẩn bị. */
    load: (videoId) => {
      if (state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING) {
        cueing = false;
        call("loadVideoById", videoId);
      } else {
        cueing = true;
        call("cueVideoById", videoId);
      }
      lastDuration = getDuration();
      emit("loadedmetadata");
    },
    handleStateChange: (next) => {
      state = next;
      if (next === YT_STATE.CUED) {
        const wasCueing = cueing;
        cueing = false;
        // Có play() đang chờ video nạp xong: giờ mới phát.
        if (wasCueing && pending.length) call("playVideo");
      } else if (next === YT_STATE.PLAYING) {
        cueing = false;
        settle(null);
        emit("play");
      } else if (next === YT_STATE.BUFFERING) {
        // Mạng chậm: đang tải thì gia hạn chờ, chưa coi là không phát được.
        pending.forEach(armTimeout);
      } else if (next === YT_STATE.PAUSED) emit("pause");
      else if (next === YT_STATE.ENDED) emit("ended");
    },
    handleError: (code) => {
      state = -1;
      cueing = false;
      // Lỗi đã được báo qua sự kiện "error"; play() đang chờ thì kết thúc êm để không báo hai lần.
      emit("error", { code });
      settle(namedError("AbortError", `YouTube lỗi ${code}`));
    },
    destroy: () => {
      settle(namedError("AbortError", "bộ phát đã gỡ"));
      Object.keys(listeners).forEach((k) => listeners[k].clear());
      syncPolling();
    },
  };
}
