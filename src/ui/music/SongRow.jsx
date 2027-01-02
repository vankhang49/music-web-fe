import React from "react";
import { IoPlay, IoPause, IoEllipsisHorizontal } from "react-icons/io5";
import { cn } from "../cn";
import { Num } from "../primitives/Typography";
import { IconButton } from "../primitives/Button";
import { CoverImage } from "../primitives/Misc";
import { ArtistLinks } from "./ArtistLinks";
import { CoverTitle } from "./CoverTitle";

export const formatDuration = (seconds) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const COVER = { md: 48, lg: 64 };

export function SongRow({ song, rank, active, playing, onPlay, onMenu, onContextMenu, actions, size = "md", showListens, maxListens, listens, showYear }) {
  const artists = (song.artists || []).map((a) => a.artistName).join(", ");
  const year = showYear ? song.releaseDate?.slice(0, 4) : null;
  const px = COVER[size] || COVER.md;
  const ratio = maxListens > 0 ? Math.min(1, (Number(listens ?? song.songListens) || 0) / maxListens) : 0;
  return (
    <div onContextMenu={onContextMenu} className={cn("flex items-center gap-3 rounded-card px-3 py-2", active ? "bg-soft" : "hover:bg-soft")}>
      {rank != null && (
        <Num size="sm" className={cn("w-9 shrink-0 text-center", rank === 1 ? "text-acc-text" : "text-muted")}>
          {String(rank).padStart(2, "0")}
        </Num>
      )}
      <CoverTitle
        className="flex-1"
        buttonProps={{ "aria-label": `${song.title} - ${artists}`, onClick: () => onPlay && onPlay(song) }}
        cover={
          <span className="relative block shrink-0 overflow-hidden rounded-xl" style={{ width: px, height: px }}>
            <CoverImage src={song.coverImageUrl} alt="" className="h-full w-full" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white opacity-0 hover:opacity-100">
              {active && playing ? <IoPause aria-hidden="true" /> : <IoPlay aria-hidden="true" />}
            </span>
          </span>
        }
        title={<span className={cn("block truncate font-bold", active ? "text-acc-text" : "text-ink")}>{song.title}</span>}
        subtitle={
          <span className="block truncate text-sm text-muted">
            <ArtistLinks artists={song.artists} />
            {year && (artists ? ` · ${year}` : year)}
          </span>
        }
      />
      {showListens && (
        <span className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-soft sm:block">
          <span data-listens-bar className="block h-full rounded-full bg-acc" style={{ width: `${ratio * 100}%` }} />
        </span>
      )}
      <span className="shrink-0 text-sm tabular-nums text-muted">{formatDuration(song.duration)}</span>
      {actions}
      {onMenu && (
        <IconButton label="Tùy chọn" size={36} onClick={onMenu}>
          <IoEllipsisHorizontal aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}
