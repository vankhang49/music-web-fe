import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { usePlayerSettings } from "./usePlayerSettings";
import { nextIndex, prevIndex, randomIndex } from "./queue";

/**
 * Bài trước / bài sau / hết bài — dùng chung cho mọi biến thể MiniPlayer và NowPlaying.
 * Logic giữ nguyên như PlayMusicFooter trước đây.
 */
export function usePlayerControls() {
  const { playSongList, songIndexList, audioRef, toggleIsPlayingSong, changeSongIndex } = usePlayMusic();
  const { random: isRandom, loop: loopSong } = usePlayerSettings();
  const length = playSongList?.length || 0;

  const prev = () => {
    if (length === 0) return;
    changeSongIndex(prevIndex(length, songIndexList));
  };

  // Phát lại bài hiện tại từ đầu (danh sách chỉ có 1 bài).
  const replayCurrentSong = () => {
    if (audioRef.current) audioRef.current.currentTime = 0;
    toggleIsPlayingSong(true);
  };

  const next = () => {
    if (length === 0) return;
    const newIndex = nextIndex({ length, current: songIndexList, random: isRandom });
    if (newIndex === songIndexList) {
      replayCurrentSong();
      return;
    }
    changeSongIndex(newIndex);
  };

  // Gọi khi thẻ <audio> phát hết bài.
  const onEnded = () => {
    if (length === 0) return;
    // Ngẫu nhiên chỉ có nghĩa khi có >= 2 bài; 1 bài thì theo chế độ lặp như bình thường.
    if (isRandom && length > 1) {
      changeSongIndex(randomIndex(length, songIndexList));
      return;
    }
    // loopSong 1 = lặp một bài: thẻ <audio> tự lặp (audio.loop), không đổi bài.
    if (loopSong === 1) return;
    if (songIndexList === length - 1) {
      if (loopSong === 2) changeSongIndex(0);
      else toggleIsPlayingSong(false);
      return;
    }
    changeSongIndex((songIndexList + 1) % length);
  };

  return { prev, next, onEnded };
}
