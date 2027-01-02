import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoChevronDown,
  IoPause,
  IoPerson,
  IoPlay,
  IoPlaySkipBack,
  IoPlaySkipForward,
  IoVolumeHigh,
  IoVolumeMute,
} from "react-icons/io5";
import { MdRepeat, MdRepeatOne, MdShuffle } from "react-icons/md";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { sourceKindOf } from "../../core/player/adapters";
import { cn } from "../cn";
import { CutFrame } from "../CutFrame";
import { useMediaQuery } from "../hooks/useBreakpoint";
import { Modal } from "../overlay/Modal";
import { Button, IconButton } from "../primitives/Button";
import { Pill } from "../primitives/Surface";
import { Num } from "../primitives/Typography";
import { useAudioTime } from "./AudioEngine";
import { ProgressBar } from "./ProgressBar";
import { formatDuration } from "./SongRow";
import { usePlayerControls } from "./usePlayerControls";
import { usePlayerSettings } from "./usePlayerSettings";
import { VideoSlot } from "./VideoSlot";

export const NOW_PLAYING_TABS = [
  { id: "lyrics", label: "Lời bài hát" },
  { id: "queue", label: "Tiếp theo" },
  { id: "comments", label: "Bình luận" },
  { id: "artists", label: "Nghệ sĩ" },
];

// Cùng thứ tự chuyển chế độ lặp với MiniPlayer: tắt (0) → lặp tất cả (2) → lặp một bài (1) → tắt.
const NEXT_LOOP = { 0: 2, 2: 1, 1: 0 };
const LOOP_LABEL = { 0: "Lặp: tắt", 2: "Lặp tất cả", 1: "Lặp một bài" };
const accShadow = { boxShadow: "0 10px 24px color-mix(in srgb, var(--acc) 45%, transparent)" };

function ArtistList({ artists, onNavigate }) {
  if (!artists.length) return <p className="m-0 text-sm text-muted">Chưa có thông tin nghệ sĩ.</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {artists.map((a) => (
        <li key={a.artistId ?? a.artistName}>
          <Link
            to={`/artists/${encodeURIComponent(a.artistName)}`}
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-card px-2 py-2 font-bold text-ink no-underline hover:bg-soft"
          >
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-muted">
              <IoPerson size={18} />
            </span>
            {a.artistName}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const sourceLink = "font-bold text-ink underline";

/** Ghi nguồn và giấy phép của bài hát; chỉ dựng liên kết khi có địa chỉ dùng được. */
function Attribution({ song }) {
  let content = null;
  if (song.source === "JAMENDO") {
    content = /^https?:\/\//i.test(song.licenseUrl || "") ? (
      <>
        Nguồn: Jamendo ·{" "}
        <a href={song.licenseUrl} target="_blank" rel="noopener noreferrer" className={sourceLink}>
          Giấy phép
        </a>
      </>
    ) : (
      "Nguồn: Jamendo"
    );
  } else if (sourceKindOf(song) === "youtube" && song.externalId) {
    content = (
      <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(song.externalId)}`} target="_blank" rel="noopener noreferrer" className={sourceLink}>
        Xem trên YouTube
      </a>
    );
  }
  return content && <p className="m-0 mt-2 text-xs text-muted">{content}</p>;
}

/**
 * Màn Đang phát toàn màn hình, mở từ MiniPlayer.
 * panels: { lyrics, queue, comments } — nội dung các tab do nơi dùng truyền vào (LyricsPlay, PlayQueue, CommentBox);
 * actions: (song) => các nút của bài đang phát (yêu thích, thêm vào playlist), nằm cạnh nhãn "Đang phát".
 * tab "Nghệ sĩ" tự vẽ liên kết /artists/:artistName. Chỉ tab đang chọn được mount.
 */
export function NowPlaying({ open, onClose, defaultTab = "lyrics", tabRequest, panels = {}, actions }) {
  const { playSongList, songIndexList, isPlayingSong, toggleIsPlayingSong } = usePlayMusic();
  const song = playSongList?.[songIndexList];
  const [tab, setTab] = useState(defaultTab);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  // Ảnh bìa vuông rộng gần bằng màn hình: chỉ cho dính khi màn đủ cao (cao ≥ 5/3 rộng) để còn chỗ
  // cho tiêu đề, điều khiển và các tab. Màn hẹp mà thấp (điện thoại xoay ngang) thì cuộn bình thường.
  const stickyCover = useMediaQuery("(max-width: 767px) and (max-aspect-ratio: 3/5)");
  const time = useAudioTime();
  const settings = usePlayerSettings();
  const { prev, next } = usePlayerControls();
  const baseId = useId();
  const tabRefs = useRef({});

  useEffect(() => {
    if (open) setTab(defaultTab);
    // tabRequest đổi mỗi lần có yêu cầu mở: đang mở sẵn ở tab khác vẫn chuyển về đúng tab.
  }, [open, defaultTab, tabRequest]);

  if (!song) return null;

  const artists = song.artists || [];
  const duration = time.duration || Number(song.duration) || 0;
  const ratio = duration ? Math.min(1, time.current / duration) : 0;
  const { random, loop, volume, setRandom, setLoop, toggleMute } = settings;
  const togglePlay = () => toggleIsPlayingSong(!isPlayingSong);
  const playSize = isDesktop ? 96 : 76;
  // Cỡ nút điều khiển theo mockup: desktop 52/60, mobile 44/54.
  const toggleSize = isDesktop ? 52 : 44;
  const skipSize = isDesktop ? 60 : 54;
  // Góc khoét của CutFrame: khối "Thu nhỏ" (trên trái) và khối nút phát (dưới phải), kể cả đường cong bán kính r.
  const tl = { w: isDesktop ? 190 : 150, h: isDesktop ? 64 : 56, r: 28 };
  const br = { w: playSize + (isDesktop ? 94 : 20), h: playSize + (isDesktop ? 54 : 20), r: isDesktop ? 34 : 26 };
  // Ô video (bài YouTube) là hình chữ nhật trong CutFrame, tránh cả hai góc:
  // desktop là dải ngang giữa hai góc; mobile là vùng dưới trái (khung vuông không đủ cao cho dải ngang ≥200px).
  const slotStyle = isDesktop
    ? { top: tl.h + tl.r, bottom: br.h + br.r, left: 0, right: 0 }
    : { top: tl.h + tl.r, bottom: 0, left: 0, right: br.w + br.r, borderBottomLeftRadius: 32 };

  const onTabKey = (e, index) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    const nextTab = NOW_PLAYING_TABS[(index + delta + NOW_PLAYING_TABS.length) % NOW_PLAYING_TABS.length];
    setTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  const cover = (
    <CutFrame
      src={song.coverImageUrl}
      alt={song.title}
      className={cn("flex-none", isDesktop ? "h-full w-[42%] max-w-[600px]" : "aspect-square w-full rounded-[32px]")}
      corners={{
        tl: {
          ...tl,
          children: (
            <div className="pl-1 pt-1">
              <Button variant="outline" size="sm" onClick={onClose} className="border-[1.5px] border-ink" icon={<IoChevronDown size={15} aria-hidden="true" />}>
                Thu nhỏ
              </Button>
            </div>
          ),
        },
        br: {
          ...br,
          children: (
            <div style={{ padding: isDesktop ? "30px 0 0 30px" : "16px 0 0 16px" }}>
              <IconButton variant="accent" size={playSize} label={isPlayingSong ? "Tạm dừng" : "Phát"} onClick={togglePlay} style={accShadow}>
                {isPlayingSong ? (
                  <IoPause size={playSize * 0.42} aria-hidden="true" />
                ) : (
                  <IoPlay size={playSize * 0.42} style={{ marginLeft: playSize * 0.05 }} aria-hidden="true" />
                )}
              </IconButton>
            </div>
          ),
        },
      }}
    >
      <VideoSlot style={{ position: "absolute", ...slotStyle }} />
    </CutFrame>
  );

  const content =
    tab === "artists" ? <ArtistList artists={artists} onNavigate={onClose} /> : panels[tab] || null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      label="Đang phát"
      size="full"
      className={cn("bg-bg", isDesktop ? "rounded-[44px] p-[26px]" : "rounded-[32px] p-3.5")}
    >
      <div className={cn("flex gap-6", isDesktop ? "h-full min-h-0 flex-row gap-8" : "flex-col")}>
        {stickyCover ? (
          // Màn hẹp và cao: ảnh bìa (và ô video) dính ở đầu vùng cuộn để khung YouTube vẫn phủ đúng chỗ
          // khi cuộn xuống lời bài hát / bình luận. Khối lấn lên lề trên 14px của hộp thoại (-mt + pt)
          // và dính ở mép trên của lề (-top-3.5) nên khi chưa cuộn bố cục y như không có khối này.
          <div data-sticky-cover="" className="sticky -top-3.5 z-10 -mt-3.5 bg-bg pt-3.5">
            {cover}
          </div>
        ) : (
          cover
        )}

        <div className={cn("flex min-w-0 flex-1 flex-col", isDesktop && "min-h-0 pr-2 pt-2")}>
          <div className="flex items-center gap-2">
            <Pill variant="accent" size="sm">Đang phát</Pill>
            {/* -my-2.5: nút 44px không làm hàng cao hơn nhãn 24px */}
            {actions && <div className="-my-2.5 ml-auto flex items-center gap-2">{actions(song)}</div>}
          </div>
          <h2
            className="m-0 mt-5 font-black text-ink lg:mt-7"
            style={{ fontSize: isDesktop ? 58 : 30, letterSpacing: "-.05em", lineHeight: 1.05, overflowWrap: "anywhere" }}
          >
            {song.title}
          </h2>
          {artists.length > 0 && (
            <p className="m-0 mt-3 truncate text-base font-bold text-muted">{artists.map((a) => a.artistName).join(", ")}</p>
          )}
          <Attribution song={song} />

          <div className={cn("flex items-end gap-4", isDesktop ? "mt-8" : "mt-5")}>
            <Num size="lg" style={isDesktop ? undefined : { fontSize: 44 }} className="text-ink">
              {formatDuration(time.current)}
            </Num>
            <Num className="pb-1 text-muted" style={{ fontSize: isDesktop ? 28 : 18 }}>
              / {formatDuration(duration)}
            </Num>
          </div>
          <ProgressBar value={ratio} onSeek={time.seek} className="mt-4" />

          <div className={cn("mt-5 flex items-center", isDesktop ? "gap-3" : "gap-2")}>
            <IconButton
              size={toggleSize}
              label="Phát ngẫu nhiên"
              aria-pressed={random}
              onClick={() => setRandom(!random)}
              className={random ? "text-acc-text" : "text-ink"}
            >
              <MdShuffle size={20} aria-hidden="true" />
            </IconButton>
            <IconButton size={skipSize} label="Bài trước" onClick={prev}>
              <IoPlaySkipBack size={22} aria-hidden="true" />
            </IconButton>
            <IconButton size={skipSize} label="Bài sau" onClick={next}>
              <IoPlaySkipForward size={22} aria-hidden="true" />
            </IconButton>
            <IconButton
              size={toggleSize}
              label={LOOP_LABEL[loop] || LOOP_LABEL[0]}
              aria-pressed={loop !== 0}
              onClick={() => setLoop(NEXT_LOOP[loop] ?? 0)}
              className={loop !== 0 ? "text-acc-text" : "text-ink"}
            >
              {loop === 1 ? <MdRepeatOne size={20} aria-hidden="true" /> : <MdRepeat size={20} aria-hidden="true" />}
            </IconButton>
            <div className="flex-1" />
            <Button
              variant="outline"
              size="sm"
              onClick={toggleMute}
              aria-label={volume === 0 ? "Bật tiếng" : "Tắt tiếng"}
              className="border-[1.5px] border-ink"
              icon={volume === 0 ? <IoVolumeMute size={15} aria-hidden="true" /> : <IoVolumeHigh size={15} aria-hidden="true" />}
            >
              {Math.round(volume * 100)}%
            </Button>
          </div>

          <div role="tablist" aria-label="Nội dung bài hát" className={cn("mt-6 flex max-w-full overflow-x-auto rounded-full bg-soft p-1.5", isDesktop ? "w-max gap-1.5" : "w-full gap-0.5")}>
            {NOW_PLAYING_TABS.map((t, i) => {
              const selected = tab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => (tabRefs.current[t.id] = el)}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${t.id}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={cn(
                    "h-8 cursor-pointer whitespace-nowrap rounded-full border-0 text-xs font-semibold",
                    isDesktop ? "shrink-0 px-4" : "min-w-0 flex-1 px-1",
                    selected ? "bg-ink text-bg" : "bg-transparent text-ink hover:bg-card"
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <div
            role="tabpanel"
            id={`${baseId}-panel`}
            aria-labelledby={`${baseId}-tab-${tab}`}
            tabIndex={0}
            className={cn("mt-3.5 rounded-card bg-card p-5 outline-none", isDesktop ? "min-h-0 flex-1 overflow-y-auto" : "min-h-[200px]")}
          >
            {content}
          </div>
        </div>
      </div>
    </Modal>
  );
}
