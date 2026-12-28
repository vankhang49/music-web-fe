import React from "react";
import { Link } from "react-router-dom";

/** Tên các nghệ sĩ, mỗi tên dẫn tới /artists/:artistName. Không được đặt bên trong <button>. */
export function ArtistLinks({ artists, className }) {
  if (!artists?.length) return null;
  return (
    <span className={className}>
      {artists.map((a, i) => (
        <React.Fragment key={a.artistId ?? a.artistName}>
          {i > 0 && ", "}
          <Link
            to={`/artists/${encodeURIComponent(a.artistName)}`}
            onClick={(e) => e.stopPropagation()}
            className="text-inherit no-underline hover:text-inherit hover:underline focus-visible:underline"
          >
            {a.artistName}
          </Link>
        </React.Fragment>
      ))}
    </span>
  );
}
