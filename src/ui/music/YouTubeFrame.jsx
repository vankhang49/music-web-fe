import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { sourceKindOf } from "../../core/player/adapters";
import { loadYouTubeApi } from "../../core/player/loadYouTubeApi";
import { createYouTubeAdapter } from "../../core/player/youtubeAdapter";
import { useMediaQuery } from "../hooks/useBreakpoint";
import { usePlayerSettings } from "./usePlayerSettings";
import { useVideoSlotTarget } from "./VideoSlot";

// YouTube yêu cầu khung nhúng nhìn thấy được, tối thiểu 200×200.
export const FRAME_SIZE = 224;
export const FRAME_SIZE_SMALL = 200;
const MIN_SLOT = 200;
const GAP = 16;
// Trên Modal (z-50) để màn Đang phát không che khung; dưới toast (react-toastify z 9999).
const Z_INDEX = 60;
const PLAYER_VARS = { controls: 0, playsinline: 1, rel: 0 };

const fitsSlot = (r) =>
  r.width >= MIN_SLOT - 0.5 &&
  r.height >= MIN_SLOT - 0.5 &&
  r.top >= -0.5 &&
  r.left >= -0.5 &&
  r.bottom <= window.innerHeight + 0.5 &&
  r.right <= window.innerWidth + 0.5;

// Modal của src/ui render hộp thoại aria-modal trong portal gắn vào <body>; portal mở sau nằm sau trong DOM.
const topmostModal = () => {
  const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
  return dialogs[dialogs.length - 1] || null;
};
// Slot chỉ dùng được khi không có modal nào che nó: hoặc không có modal, hoặc slot nằm trong modal trên cùng.
const slotUsable = (target) => {
  const modal = topmostModal();
  return !modal || modal.contains(target);
};

// Khung nổi đặt ngay trên trình phát (thanh dưới desktop / viên nổi mobile).
function floatingBottom() {
  const bar = document.querySelector("[data-player-slot]");
  const r = bar?.getBoundingClientRect();
  if (!r || r.height === 0) return GAP;
  return Math.max(0, window.innerHeight - r.top) + GAP;
}

/** Vị trí khung: phủ lên VideoSlot đang hiển thị nếu đủ chỗ, không thì nổi ở góc dưới phải. */
function useFramePosition(active) {
  const target = useVideoSlotTarget();
  const [pos, setPos] = useState({ mode: "float", bottom: GAP });

  useLayoutEffect(() => {
    if (!active) return undefined;
    const update = () => {
      const r = target?.isConnected ? target.getBoundingClientRect() : null;
      const next =
        r && fitsSlot(r) && slotUsable(target)
          ? { mode: "slot", top: r.top, left: r.left, width: r.width, height: r.height, radius: getComputedStyle(target).borderRadius }
          : { mode: "float", bottom: floatingBottom() };
      setPos((prev) => (Object.keys(next).every((k) => prev[k] === next[k]) && prev.mode === next.mode ? prev : next));
    };
    update();
    const frame = requestAnimationFrame(update);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    if (ro) {
      if (target) ro.observe(target);
      const bar = document.querySelector("[data-player-slot]");
      if (bar) ro.observe(bar);
    }
    // Mở/đóng modal (portal thêm/bớt con của <body>) thì xét lại slot.
    const mo = typeof MutationObserver === "function" ? new MutationObserver(update) : null;
    mo?.observe(document.body, { childList: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [active, target]);

  return pos;
}

/**
 * Khung nhúng YouTube duy nhất của ứng dụng (IFrame API chính thức). Luôn mount cạnh thẻ <audio>;
 * chỉ nạp API khi lần đầu gặp bài YouTube, chỉ hiện khi bài hiện tại là YouTube.
 * Lo phần việc AudioEngine làm cho <audio>: âm lượng, tự phát khi đổi bài, hết bài → onEnded / lặp.
 */
export function YouTubeFrame({ onEnded }) {
  const { registerAdapter, isPlayingSong, playSongList, songIndexList, toggleIsPlayingSong } = usePlayMusic();
  const { loop, volume } = usePlayerSettings();
  const song = playSongList?.[songIndexList];
  const isYouTube = sourceKindOf(song) === "youtube";
  const videoId = isYouTube ? song?.externalId || null : null;
  const small = useMediaQuery("(max-width: 767px)");
  const pos = useFramePosition(isYouTube);

  const hostRef = useRef(null);
  const [wanted, setWanted] = useState(false);
  const [adapter, setAdapter] = useState(null);
  // Lần nạp API thứ mấy: tăng lên để thử lại sau khi nạp lỗi.
  const [attempt, setAttempt] = useState(0);
  const loadFailed = useRef(false);

  const latest = useRef({});
  latest.current = { isPlayingSong, toggleIsPlayingSong, onEnded, loop, length: playSongList?.length || 0 };

  // Giống AudioEngine: không phát được thì đưa context về "đang dừng". AbortError (bị ngắt) thì bỏ qua.
  const playSafely = useCallback((a) => {
    a.play().catch((err) => {
      if (err?.name === "AbortError") return;
      if (latest.current.isPlayingSong && a.isPaused()) latest.current.toggleIsPlayingSong(false);
    });
  }, []);

  useEffect(() => {
    if (isYouTube) setWanted(true);
  }, [isYouTube]);

  // Nạp API lỗi (mạng chập chờn): thử lại khi người dùng chọn bài YouTube khác hoặc bấm phát lại,
  // không thử liên tục.
  useEffect(() => {
    if (!isYouTube || !loadFailed.current) return;
    loadFailed.current = false;
    setAttempt((n) => n + 1);
  }, [isYouTube, videoId, songIndexList, isPlayingSong]);

  useEffect(() => {
    const host = hostRef.current;
    if (!wanted || !host) return undefined;
    let alive = true;
    let ytPlayer = null;
    let created = null;
    loadYouTubeApi()
      .then((YT) => {
        if (!alive) return;
        const mount = document.createElement("div");
        host.appendChild(mount);
        ytPlayer = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          playerVars: PLAYER_VARS,
          events: {
            onReady: (e) => {
              if (!alive) return;
              const iframe = host.querySelector("iframe");
              if (iframe) {
                iframe.tabIndex = -1;
                iframe.style.width = "100%";
                iframe.style.height = "100%";
                iframe.style.border = "0";
              }
              created = createYouTubeAdapter(e?.target || ytPlayer);
              setAdapter(created);
              registerAdapter("youtube", created);
            },
            onStateChange: (e) => created?.handleStateChange(e.data),
            onError: (e) => created?.handleError(e.data),
          },
        });
      })
      // Không nạp được API: PlayMusicContext hết hạn chờ bộ phát sẽ báo lỗi; lần chọn bài sau thử lại.
      .catch(() => {
        if (alive && !created) loadFailed.current = true;
      });
    return () => {
      alive = false;
      if (created) {
        created.destroy();
        registerAdapter("youtube", null);
      }
      setAdapter(null);
      if (typeof ytPlayer?.destroy === "function") ytPlayer.destroy();
      host.innerHTML = "";
    };
  }, [wanted, attempt, registerAdapter]);

  useEffect(() => {
    if (adapter) adapter.setVolume(volume);
  }, [adapter, volume]);

  // Đổi bài (hoặc bộ phát vừa sẵn sàng) khi đang phát thì phát luôn bài mới.
  useEffect(() => {
    if (!adapter || !videoId) return;
    adapter.load(videoId);
    if (latest.current.isPlayingSong) playSafely(adapter);
  }, [adapter, videoId, playSafely]);

  // Hết bài: cùng logic với <audio> (lặp một bài thì <audio> tự lặp, không báo ended).
  useEffect(() => {
    if (!adapter) return undefined;
    return adapter.on("ended", () => {
      const { onEnded: ended, loop: mode, length } = latest.current;
      if (mode === 1) {
        adapter.seek(0);
        playSafely(adapter);
        return;
      }
      if (ended) ended();
      if (mode === 2 && length === 1) {
        adapter.seek(0);
        playSafely(adapter);
      }
    });
  }, [adapter, playSafely]);

  const size = small ? FRAME_SIZE_SMALL : FRAME_SIZE;
  const box =
    pos.mode === "slot"
      ? { top: pos.top, left: pos.left, width: pos.width, height: pos.height, borderRadius: pos.radius }
      : { right: GAP, bottom: pos.bottom, width: size, height: size, borderRadius: 16 };

  // Portal ra <body>: trình phát nằm trong lớp xếp chồng riêng (fixed) của AppShell, ở trong đó thì
  // z-index nào cũng bị Modal (z-50) đè.
  return createPortal(
    <div
      data-testid="youtube-frame"
      data-mode={pos.mode}
      aria-hidden={isYouTube ? undefined : true}
      style={{
        position: "fixed",
        zIndex: Z_INDEX,
        overflow: "hidden",
        background: "#000",
        visibility: isYouTube ? "visible" : "hidden",
        pointerEvents: isYouTube ? undefined : "none",
        boxShadow: pos.mode === "float" ? "0 10px 30px rgba(0,0,0,.25)" : undefined,
        ...box,
      }}
    >
      <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />
    </div>,
    document.body
  );
}
