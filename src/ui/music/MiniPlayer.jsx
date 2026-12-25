import React from "react";
import { IoPause, IoPlay, IoPlaySkipBack, IoPlaySkipForward, IoVolumeHigh, IoVolumeMute, IoList } from "react-icons/io5";
import { MdRepeat, MdRepeatOne, MdShuffle, MdLyrics } from "react-icons/md";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";
import { CoverImage } from "../primitives/Misc";
import { ProgressBar } from "./ProgressBar";
import { Slider } from "./Slider";
import { formatDuration } from "./SongRow";
import { usePlayerSettings } from "./usePlayerSettings";
import { useAudioTime } from "./AudioEngine";
import { VideoSlot } from "./VideoSlot";

// Thứ tự chuyển chế độ lặp giống lvq: tắt (0) → lặp tất cả (2) → lặp một bài (1) → tắt.
const NEXT_LOOP = { 0: 2, 2: 1, 1: 0 };
const LOOP_LABEL = { 0: "Lặp: tắt", 2: "Lặp tất cả", 1: "Lặp một bài" };

const artistNames = (song) => (song?.artists || []).map((a) => a.artistName).join(", ");

function SongInfo({ song, size = 56, className, coverClassName, onOpen }) {
  const Tag = onOpen ? "button" : "div";
  const props = onOpen ? { type: "button", onClick: onOpen, "aria-label": "Mở trình phát", title: song?.title } : {};
  return (
    <Tag {...props} className={cn("flex min-w-0 items-center gap-3", onOpen && "cursor-pointer border-0 bg-transparent p-0 text-left", className)}>
      <CoverImage src={song?.coverImageUrl} alt="" className={cn("shrink-0 rounded-2xl", coverClassName)} style={{ width: size, height: size }} />
      <div className="min-w-0">
        <p className="m-0 truncate text-sm font-bold text-ink">{song?.title}</p>
        <p className="m-0 truncate text-xs text-muted">{artistNames(song)}</p>
      </div>
    </Tag>
  );
}

const accShadow = { boxShadow: "0 10px 24px color-mix(in srgb, var(--acc) 45%, transparent)" };

function PlayButton({ isPlaying, onClick, size = 64 }) {
  return (
    <IconButton variant="accent" size={size} label={isPlaying ? "Tạm dừng" : "Phát"} onClick={onClick} style={accShadow}>
      {isPlaying ? <IoPause size={size * 0.4} /> : <IoPlay size={size * 0.4} style={{ marginLeft: size * 0.05 }} />}
    </IconButton>
  );
}

function ToggleButton({ active, label, onClick, children }) {
  return (
    <IconButton
      size={40}
      label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn("bg-transparent", active ? "text-acc-text" : "text-muted")}
    >
      {children}
    </IconButton>
  );
}

function Transport({ isPlaying, onPlay, onPrev, onNext, settings, playSize = 64 }) {
  const { random, loop, setRandom, setLoop } = settings;
  return (
    <div className="flex items-center justify-center gap-2">
      <ToggleButton active={random} label="Phát ngẫu nhiên" onClick={() => setRandom(!random)}>
        <MdShuffle size={20} />
      </ToggleButton>
      <IconButton size={44} label="Bài trước" className="bg-transparent" onClick={onPrev}>
        <IoPlaySkipBack size={20} />
      </IconButton>
      <PlayButton isPlaying={isPlaying} onClick={onPlay} size={playSize} />
      <IconButton size={44} label="Bài sau" className="bg-transparent" onClick={onNext}>
        <IoPlaySkipForward size={20} />
      </IconButton>
      <ToggleButton active={loop !== 0} label={LOOP_LABEL[loop] || LOOP_LABEL[0]} onClick={() => setLoop(NEXT_LOOP[loop] ?? 0)}>
        {loop === 1 ? <MdRepeatOne size={20} /> : <MdRepeat size={20} />}
      </ToggleButton>
    </div>
  );
}

function Progress({ time }) {
  const ratio = time.duration ? time.current / time.duration : 0;
  return (
    <div className="flex w-full min-w-0 items-center gap-2">
      <span className="w-10 text-right text-xs tabular-nums text-muted">{formatDuration(time.current)}</span>
      <ProgressBar value={ratio} onSeek={time.seek} className="flex-1" />
      <span className="w-10 text-xs tabular-nums text-muted">{formatDuration(time.duration)}</span>
    </div>
  );
}

function Volume({ settings, className }) {
  const { volume, setVolume, toggleMute } = settings;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <IconButton size={36} label={volume === 0 ? "Bật tiếng" : "Tắt tiếng"} className="bg-transparent" onClick={toggleMute}>
        {volume === 0 ? <IoVolumeMute size={18} /> : <IoVolumeHigh size={18} />}
      </IconButton>
      <Slider value={volume} min={0} max={1} step={0.01} onChange={setVolume} label="Âm lượng" className="w-24" />
    </div>
  );
}

/**
 * Trình phát thu gọn.
 * - bar: thanh dưới trên desktop, nút phát 64px, tiến độ nằm cạnh nút (compact=true: chỉ ảnh, tên, phát, sau).
 * - card: khối dọc ở cột phải trang chủ.
 * - floating: viên nổi trên mobile.
 */
export function MiniPlayer({
  variant = "bar",
  compact = false,
  showToolbar = true,
  onPrev,
  onNext,
  onOpenNowPlaying,
  onOpenQueue,
  onOpenLyrics,
  actions,
  className,
}) {
  const { playSongList, songIndexList, isPlayingSong, toggleIsPlayingSong } = usePlayMusic();
  const settings = usePlayerSettings();
  const time = useAudioTime();
  const song = playSongList?.[songIndexList];
  const togglePlay = () => toggleIsPlayingSong(!isPlayingSong);
  const stop = (fn) => (e) => {
    e.stopPropagation();
    if (fn) fn();
  };

  if (variant === "floating" || (variant === "bar" && compact)) {
    const ratio = time.duration ? time.current / time.duration : 0;
    return (
      <div
        data-variant={variant}
        className={cn(
          "relative flex w-full items-center gap-2.5",
          variant === "floating" && "h-16 overflow-hidden rounded-[24px] bg-card px-2 shadow-[0_10px_30px_rgba(0,0,0,.12)]",
          className
        )}
      >
        <SongInfo song={song} size={48} className="flex-1" coverClassName="rounded-2xl" onOpen={onOpenNowPlaying} />
        {actions}
        <PlayButton isPlaying={isPlayingSong} onClick={stop(togglePlay)} size={44} />
        <IconButton size={40} label="Bài sau" className="bg-transparent" onClick={stop(onNext)}>
          <IoPlaySkipForward size={18} />
        </IconButton>
        {variant === "floating" && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-soft">
            <div className="h-full bg-acc" style={{ width: `${ratio * 100}%` }} />
          </div>
        )}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div data-variant="card" className={cn("flex flex-col gap-4 rounded-card bg-card p-5", className)}>
        <button type="button" className="border-none bg-transparent p-0 text-left" onClick={onOpenNowPlaying} aria-label="Mở trình phát">
          {/* Bài YouTube: khung video phủ đúng lên ô ảnh bìa này. */}
          <VideoSlot className="rounded-card">
            <CoverImage src={song?.coverImageUrl} alt="" className="aspect-square w-full rounded-card" />
          </VideoSlot>
        </button>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-base font-bold text-ink">{song?.title}</p>
            <p className="m-0 truncate text-sm text-muted">{artistNames(song)}</p>
          </div>
          {actions}
        </div>
        <Progress time={time} />
        <Transport isPlaying={isPlayingSong} onPlay={togglePlay} onPrev={onPrev} onNext={onNext} settings={settings} />
        <Volume settings={settings} className="justify-center" />
      </div>
    );
  }

  return (
    <div data-variant="bar" className={cn("flex w-full items-center gap-4", className)}>
      <div className="flex min-w-0 flex-1 basis-0 items-center gap-2">
        <SongInfo song={song} className="min-w-0" onOpen={onOpenNowPlaying} />
        {actions}
      </div>
      <div className="flex w-full min-w-0 max-w-2xl flex-[2] items-center gap-4">
        <Transport isPlaying={isPlayingSong} onPlay={togglePlay} onPrev={onPrev} onNext={onNext} settings={settings} playSize={64} />
        <Progress time={time} />
      </div>
      <div className="flex flex-1 basis-0 items-center justify-end gap-1">
        {showToolbar && (
          <>
            {onOpenLyrics && (
              <IconButton size={36} label="Lời bài hát" className="bg-transparent" onClick={onOpenLyrics}>
                <MdLyrics size={18} />
              </IconButton>
            )}
            {onOpenQueue && (
              <IconButton size={36} label="Danh sách phát" className="bg-transparent" onClick={onOpenQueue}>
                <IoList size={18} />
              </IconButton>
            )}
            <Volume settings={settings} />
          </>
        )}
      </div>
    </div>
  );
}
