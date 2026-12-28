import React from "react";
import {CoverImage, cn} from "../../ui";

export const ROW = "flex w-full items-center gap-3 rounded-card border-0 bg-transparent px-2 py-2 text-left font-[inherit] text-ink no-underline enabled:cursor-pointer enabled:hover:bg-soft";

export const RowSpinner = () => (
    <span role="status" aria-label="Đang thêm bài"
          className="ml-auto h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-solid border-line border-t-[var(--acc)]"/>
);

export const CatalogSkeleton = ({className}) => (
    <div data-testid="catalog-skeleton" aria-hidden="true" className={cn("flex flex-col gap-1", className)}>
        {[0, 1, 2].map((i) => (
            <div key={i} className="flex animate-pulse items-center gap-3 px-2 py-2">
                <span className="h-10 w-10 shrink-0 rounded-xl bg-line"/>
                <span className="flex flex-1 flex-col gap-2">
                    <span className="h-3 w-1/2 rounded-full bg-line"/>
                    <span className="h-3 w-1/3 rounded-full bg-line"/>
                </span>
            </div>
        ))}
    </div>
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
