import {Link} from "react-router-dom";
import React from "react";
import {PiMicrophoneStage} from "react-icons/pi";
import {CoverImage, Modal} from "../../ui";

const actionBtn = "flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-soft [&>svg]:h-5 [&>svg]:w-5 [&>svg]:shrink-0 [&>svg]:text-muted";

/**
 * Menu bài hát. Chỉ hiển thị điều khiển có hành động thật (spec 5.5):
 * liên kết tới trang nghệ sĩ, và "Lời bài hát" khi nơi dùng truyền onOpenLyrics.
 */
const ModalSongMenu = ({isOpen, onClose, song, onOpenLyrics}) => (
    <Modal open={isOpen} onClose={onClose} label="Tùy chọn bài hát" className="max-w-xs p-4">
        <div className="flex items-center gap-3">
            <CoverImage src={song.coverImageUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
            <div className="min-w-0">
                <p className="m-0 truncate text-sm font-bold text-ink">{song.title}</p>
                <p className="m-0 truncate text-xs text-muted">
                    {song.artists?.map((artist, index) => (
                        <React.Fragment key={artist.artistId}>
                            <Link to={`/artists/${encodeURIComponent(artist.artistName)}`} onClick={onClose} className="text-muted no-underline hover:text-ink">
                                {artist.artistName}
                            </Link>
                            {index !== song.artists.length - 1 && <span>, </span>}
                        </React.Fragment>
                    ))}
                </p>
            </div>
        </div>
        {onOpenLyrics && (
            <div className="mt-3">
                <button type="button" className={actionBtn} onClick={() => {
                    onClose();
                    onOpenLyrics();
                }}>
                    <PiMicrophoneStage aria-hidden="true"/>Lời bài hát
                </button>
            </div>
        )}
        {song.provide && <p className="m-0 mt-2 px-3 text-xs text-muted">Cung cấp bởi {song.provide}</p>}
    </Modal>
);

export default ModalSongMenu;
