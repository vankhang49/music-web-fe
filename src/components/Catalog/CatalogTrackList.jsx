import React from "react";
import {CoverImage, cn} from "../../ui";

export const ROW = "flex w-full items-center gap-3 rounded-card border-0 bg-transparent px-2 py-2 text-left font-[inherit] text-ink no-underline enabled:cursor-pointer enabled:hover:bg-soft";

export const RowSpinner = () => (
    <span role="status" aria-label="Đang thêm bài"
          className="ml-auto h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-solid border-line border-t-[var(--acc)]"/>
);

/** Danh sách bài kho nhạc; busy khác null thì khoá mọi dòng, "it-{itunesTrackId}" là dòng đang thêm. */
export default function CatalogTrackList({tracks, busy, onAdd, className}) {
    return (
        <ul className={cn("m-0 flex list-none flex-col gap-1 p-0", className)}>
            {tracks.map((track) => (
                <li key={track.itunesTrackId}>
                    <button type="button" className={ROW} disabled={busy !== null}
                            onClick={() => onAdd(track.itunesTrackId)}>
                        <CoverImage src={track.artworkUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold">{track.title}</span>
                            <span className="block truncate text-xs text-muted">{track.artistName}</span>
                            <span className="block truncate text-xs text-muted">
                                {[track.albumTitle, track.releaseYear].filter(Boolean).join(" · ")}
                            </span>
                        </span>
                        {busy === `it-${track.itunesTrackId}` && <RowSpinner/>}
                    </button>
                </li>
            ))}
        </ul>
    );
}
