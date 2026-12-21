import {Link} from "react-router-dom";
import React from "react";
import {IoBan, IoHeartOutline} from "react-icons/io5";
import {IoIosAddCircleOutline, IoIosArrowForward, IoIosLink} from "react-icons/io";
import {PiMicrophoneStage, PiMusicNotesPlusLight} from "react-icons/pi";
import {MdNextPlan} from "react-icons/md";
import {HiOutlineSignal} from "react-icons/hi2";
import {RiShareForwardLine} from "react-icons/ri";
import {CoverImage, Modal} from "../../ui";

const menuItem = "flex items-center gap-3 rounded-2xl px-3 py-2 text-sm text-ink [&>svg]:h-5 [&>svg]:w-5 [&>svg]:shrink-0 [&>svg]:text-muted";
const quickBtn = "flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-2xl border-0 bg-transparent py-2 text-xs font-semibold text-ink hover:bg-card [&>svg]:h-5 [&>svg]:w-5";

/** Menu bài hát (mở từ nút "Tùy chọn bài hát" của trình phát). onOpenLyrics: mở tab Lời bài hát. */
const ModalSongMenu = ({isOpen, onClose, song, onOpenLyrics}) => (
    <Modal open={isOpen} onClose={onClose} label="Tùy chọn bài hát" className="max-w-xs p-4">
        <div className="flex items-center gap-3">
            <CoverImage src={song.coverImageUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
            <div className="min-w-0">
                <p className="m-0 truncate text-sm font-bold text-ink">{song.title}</p>
                <p className="m-0 truncate text-xs text-muted">
                    {song.artists?.map((artist, index) => (
                        <React.Fragment key={artist.artistId}>
                            <Link to={`/artists/${artist.artistName}`} onClick={onClose} className="text-muted no-underline hover:text-ink">
                                {artist.artistName}
                            </Link>
                            {index !== song.artists.length - 1 && <span>, </span>}
                        </React.Fragment>
                    ))}
                </p>
            </div>
        </div>
        <div className="mt-3 flex gap-1 rounded-2xl bg-soft p-1">
            <button type="button" className={quickBtn} onClick={() => {
                onClose();
                if (onOpenLyrics) onOpenLyrics();
            }}>
                <PiMicrophoneStage aria-hidden="true"/>Lời bài hát
            </button>
            <button type="button" className={quickBtn}>
                <IoBan aria-hidden="true"/>Chặn
            </button>
        </div>
        <ul className="m-0 mt-2 flex list-none flex-col p-0">
            <li className={menuItem}><IoHeartOutline/>Thêm vào thư viện</li>
            <li className={menuItem}><PiMusicNotesPlusLight/>Thêm vào danh sách phát</li>
            <li className={menuItem}><MdNextPlan/>Phát tiếp theo</li>
            <li className={menuItem}><HiOutlineSignal/>Phát nội dung tương tự</li>
            <li className={menuItem}><IoIosAddCircleOutline/>Thêm vào Playlist<IoIosArrowForward className="ml-auto"/></li>
            <li className={menuItem}><IoIosLink/>Sao chép link</li>
            <li className={menuItem}><RiShareForwardLine/>Chia sẻ<IoIosArrowForward className="ml-auto"/></li>
        </ul>
        {song.provide && <p className="m-0 mt-2 px-3 text-xs text-muted">Cung cấp bởi {song.provide}</p>}
    </Modal>
);

export default ModalSongMenu;
