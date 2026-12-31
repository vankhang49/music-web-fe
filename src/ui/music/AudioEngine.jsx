import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { usePlayerSettings } from "./usePlayerSettings";
import { createAudioAdapter, sourceKindOf } from "../../core/player/adapters";
import { YouTubeFrame } from "./YouTubeFrame";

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
 * Thẻ <audio> duy nhất của ứng dụng. Luôn mount; đăng ký bộ phát "audio" cho PlayMusicContext
 * để toggleIsPlayingSong() gọi play()/pause() trên đúng phần tử.
 * Kèm khung YouTube duy nhất (YouTubeFrame) cho các bài nguồn YouTube.
 */
export function AudioEngine({ onEnded, onTime }) {
  const { registerAdapter, isPlayingSong, playSongList, songIndexList, toggleIsPlayingSong } = usePlayMusic();
  const { loop, volume } = usePlayerSettings();
  const song = playSongList?.[songIndexList];
  const src = (sourceKindOf(song) === "audio" && song?.songUrl) || undefined;
  const audioRef = useRef(null);

  useLayoutEffect(() => {
    registerAdapter("audio", createAudioAdapter(audioRef.current));
    return () => registerAdapter("audio", null);
  }, [registerAdapter]);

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
  }, [loop, src]);

  useLayoutEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // Đổi bài khi đang phát thì phát luôn bài mới. Layout effect để play() chạy trước các sự kiện
  // media do việc đổi src xếp hàng.
  useLayoutEffect(() => {
    const audio = audioRef.current;
    if (src) {
      if (playingRef.current) safePlay(audio, onBlocked);
    } else if (audio?.currentSrc) {
      // Gỡ thuộc tính src không dừng nguồn đang nạp: phải dừng và nạp lại.
      audio.pause();
      audio.load();
    }
  }, [src, onBlocked]);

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
    <>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onEnded={handleEnded}
        onTimeUpdate={handleTime}
        onLoadedMetadata={handleTime}
        style={{ display: "none" }}
      />
      <YouTubeFrame onEnded={onEnded} />
    </>
  );
}

/** Thời gian phát hiện tại của bộ phát đang hoạt động. */
export function useAudioTime() {
  const { player, playSongList, songIndexList } = usePlayMusic();
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const song = playSongList?.[songIndexList];

  useEffect(() => {
    if (!player) {
      setTime({ current: 0, duration: 0 });
      return undefined;
    }
    const sync = () => setTime({ current: player.getCurrentTime(), duration: player.getDuration() });
    sync();
    const offs = ["timeupdate", "loadedmetadata"].map((ev) => player.on(ev, sync));
    return () => offs.forEach((off) => off());
  }, [player, song]);

  const seek = useCallback(
    (ratio) => {
      const duration = player?.getDuration();
      if (!duration) return;
      player.seek(Math.min(1, Math.max(0, ratio)) * duration);
    },
    [player]
  );

  return { ...time, seek };
}
