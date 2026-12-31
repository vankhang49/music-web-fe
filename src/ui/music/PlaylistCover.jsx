import React from "react";
import { cn } from "../cn";
import { CoverImage } from "../primitives/Misc";

/** Bìa playlist: ảnh riêng; không có thì ghép 2×2 từ 4 bài đầu, hoặc lấy ảnh bài đầu. */
export function PlaylistCover({ playlist, className }) {
  const songs = Array.isArray(playlist?.songs) ? playlist.songs : [];
  if (!playlist?.coverImageUrl && songs.length >= 4) {
    return (
      <div className={cn("grid grid-cols-2 grid-rows-2 overflow-hidden", className)}>
        {songs.slice(0, 4).map((song, i) => (
          <CoverImage key={song.songId ?? i} src={song.coverImageUrl} alt="" className="h-full min-h-0 w-full min-w-0" />
        ))}
      </div>
    );
  }
  return <CoverImage src={playlist?.coverImageUrl || songs[0]?.coverImageUrl} alt="" className={className} />;
}
