import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { usePlayerSettings } from "./usePlayerSettings";

// onBlocked được gọi khi play() bị từ chối thật (autoplay bị chặn, nguồn hỏng...).
// AbortError (play bị ngắt vì đổi bài nhanh) thì bỏ qua: bài mới sẽ tự phát.
const safePlay = (audio, onBlocked) => {
  if (!audio) return;
  const p = audio.play();
  if (p && typeof p.catch === "function") {
    p.catch((err) => {
      if (err?.name === "AbortError") return;
      if (onBlocked && audio.paused) onBlocked();
    });
  }
};

/**
 * Thẻ <audio> duy nhất của ứng dụng. Luôn mount; audioRef của PlayMusicContext trỏ vào đây
 * để toggleIsPlayingSong() gọi play()/pause() trên đúng phần tử.
 */
export function AudioEngine({ onEnded, onTime }) {
  const { audioRef, isPlayingSong, playSongList, songIndexList, toggleIsPlayingSong } = usePlayMusic();
  const { loop, volume } = usePlayerSettings();
  const src = playSongList?.[songIndexList]?.songUrl;

  const playingRef = useRef(isPlayingSong);
  playingRef.current = isPlayingSong;
  const toggleRef = useRef(toggleIsPlayingSong);
  toggleRef.current = toggleIsPlayingSong;

  // Không phát được thì đưa context về "đang dừng" để nút phát và bộ đếm lượt nghe khớp thực tế.
  // toggleIsPlayingSong(false) chỉ gọi pause(), không gọi play() nên không tạo vòng lặp.
  const onBlocked = useCallback(() => {
    if (playingRef.current && toggleRef.current) toggleRef.current(false);
  }, []);

  useLayoutEffect(() => {
    if (audioRef.current) audioRef.current.loop = loop === 1;
  }, [audioRef, loop, src]);

  useLayoutEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [audioRef, volume]);

  // Đổi bài khi đang phát thì phát luôn bài mới.
  useEffect(() => {
    if (src && playingRef.current) safePlay(audioRef.current, onBlocked);
  }, [audioRef, src, onBlocked]);

  const handleTime = (e) => {
    if (onTime) onTime(e.currentTarget.currentTime, e.currentTarget.duration);
  };

  const handleEnded = (e) => {
    if (onEnded) onEnded(e);
    // lvq phát lại khi bài kết thúc mà nguồn không đổi (danh sách 1 bài + lặp tất cả).
    if (loop === 2 && playSongList?.length === 1) {
      e.currentTarget.currentTime = 0;
      safePlay(e.currentTarget, onBlocked);
    }
  };

  return (
    <audio
      ref={audioRef}
      src={src}
      preload="metadata"
      onEnded={handleEnded}
      onTimeUpdate={handleTime}
      onLoadedMetadata={handleTime}
      style={{ display: "none" }}
    />
  );
}

/** Thời gian phát hiện tại của thẻ <audio> trong PlayMusicContext. */
export function useAudioTime() {
  const { audioRef, playSongList, songIndexList } = usePlayMusic();
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const src = playSongList?.[songIndexList]?.songUrl;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const sync = () => {
      const d = audio.duration;
      setTime({ current: audio.currentTime || 0, duration: Number.isFinite(d) ? d : 0 });
    };
    sync();
    const events = ["timeupdate", "loadedmetadata", "durationchange", "emptied"];
    events.forEach((ev) => audio.addEventListener(ev, sync));
    return () => events.forEach((ev) => audio.removeEventListener(ev, sync));
  }, [audioRef, src]);

  const seek = useCallback(
    (ratio) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration) || !audio.duration) return;
      audio.currentTime = Math.min(1, Math.max(0, ratio)) * audio.duration;
    },
    [audioRef]
  );

  return { ...time, seek };
}
