import React, {useEffect, useLayoutEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Link} from "react-router-dom";
import {toast} from "react-toastify";
import copy from "clipboard-copy";
import {IoAlbumsOutline, IoChatbubbleOutline, IoHeart, IoHeartOutline, IoLinkOutline} from "react-icons/io5";
import {MdOutlinePlaylistPlay, MdOutlineQueueMusic} from "react-icons/md";
import {PiMicrophoneStage} from "react-icons/pi";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {useAuth} from "../../core/contexts/AuthContext";
import {loadFavoriteSongs, setFavoriteSong, useFavoriteSongs} from "../../core/favorites/favoriteSongs";
import {getSongById} from "../../core/services/SongService";
import {ArtistLinks, CoverImage} from "../../ui";
import {songToast} from "./SongToast";
import {placeMenu} from "./menuPosition";

const ITEM = "flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 py-2.5 text-left text-sm font-semibold text-ink no-underline outline-none hover:bg-soft focus:bg-soft [&>svg]:h-5 [&>svg]:w-5 [&>svg]:shrink-0 [&>svg]:text-muted";

const NEXT_MESSAGE = {
    started: "Đang phát bài này",
    inserted: "Sẽ phát ngay sau bài hiện tại",
    skipped: "Bài này đang phát hoặc đã xếp kế tiếp",
};

/**
 * Menu của một bài hát, mở tại con trỏ (chuột phải) hoặc dưới nút "...".
 * Chỉ hiện mục có hành động thật. song.partial: bài từ kết quả tìm kiếm, chưa đủ thông tin để phát,
 * nên lấy đủ từ máy chủ trước khi đưa vào hàng chờ.
 */
export function SongMenu({song, anchor, onClose, onOpenNowPlaying}) {
    const {playSongList, songIndexList, insertNext, appendSong} = usePlayMusic();
    const {status, user} = useAuth();
    const favorites = useFavoriteSongs();
    const menuRef = useRef(null);
    const [position, setPosition] = useState(null);

    const userId = status === "authenticated" ? user?.userId : null;
    const isCurrent = playSongList[songIndexList]?.songId === song.songId;
    const isFavorite = userId != null && favorites.userId === userId && Boolean(favorites.ids?.has(song.songId));

    useLayoutEffect(() => {
        const {width, height} = menuRef.current.getBoundingClientRect();
        setPosition(placeMenu(anchor, {width, height}, {width: window.innerWidth, height: window.innerHeight}));
    }, [anchor, song]);

    useEffect(() => {
        // Lỗi thì bỏ qua: bấm vào mục yêu thích sẽ thử lại và báo.
        if (userId != null) loadFavoriteSongs(userId).catch(() => {});
    }, [userId]);

    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        const opener = document.activeElement;
        menuRef.current.focus({preventScroll: true});
        const close = () => onCloseRef.current();
        // Nghe thao tác cuộn của người dùng, không nghe "scroll": trang trôi nốt hay lời tự cuộn không được đóng menu.
        const onUserScroll = (e) => {
            if (!menuRef.current?.contains(e.target)) close();
        };
        // Pha capture: phím dùng cho menu không lọt xuống Modal bên dưới (Esc sẽ đóng cả hai).
        const onKeyDown = (e) => {
            const items = Array.from(menuRef.current?.querySelectorAll("[role=menuitem]") || []);
            const at = items.indexOf(document.activeElement);
            const target = {
                ArrowDown: items[(at + 1) % items.length],
                ArrowUp: items[at <= 0 ? items.length - 1 : at - 1],
                Home: items[0],
                End: items[items.length - 1],
            }[e.key];
            if (e.key === "Escape" || e.key === "Tab") close();
            else if (target) target.focus();
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        window.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("wheel", onUserScroll, {capture: true, passive: true});
        window.addEventListener("touchmove", onUserScroll, {capture: true, passive: true});
        window.addEventListener("resize", close);
        return () => {
            window.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("wheel", onUserScroll, true);
            window.removeEventListener("touchmove", onUserScroll, true);
            window.removeEventListener("resize", close);
            if (opener?.isConnected) opener.focus?.({preventScroll: true});
        };
    }, []);

    // Chuột phải ra ngoài menu: đóng, rồi chuyển sự kiện cho phần tử nằm dưới (vd. mở menu của bài khác).
    const onBackdropContextMenu = (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        const {clientX, clientY, currentTarget} = e;
        currentTarget.style.pointerEvents = "none";
        const below = document.elementFromPoint?.(clientX, clientY);
        // Mở menu bài khác thì React dùng lại chính lớp nền này: phải bật nhận chuột lại.
        currentTarget.style.pointerEvents = "";
        below?.dispatchEvent(
            new MouseEvent("contextmenu", {bubbles: true, cancelable: true, clientX, clientY, button: 2}));
    };

    const run = (action) => () => {
        onClose();
        action();
    };

    const withFullSong = async (use) => {
        const full = song.partial ? await getSongById(song.songId) : song;
        if (!full?.songId) {
            toast.error("Không lấy được bài này, thử lại sau");
            return;
        }
        use(full);
    };

    const playNext = () => withFullSong((full) => toast.info(...songToast(song, NEXT_MESSAGE[insertNext(full)])));

    const addToQueue = () => withFullSong((full) => {
        if (appendSong(full)) toast.success(...songToast(song, "Đã thêm vào hàng chờ"));
        else toast.info(...songToast(song, "Bài này đã có trong hàng chờ"));
    });

    const toggleFavorite = async () => {
        if (userId == null) {
            toast.info(status === "guest" ? "Đăng nhập để lưu bài yêu thích" : "Chưa kiểm tra được đăng nhập, thử lại sau");
            return;
        }
        try {
            await setFavoriteSong(userId, song, !isFavorite);
            toast.success(...songToast(song, isFavorite ? "Đã bỏ khỏi yêu thích" : "Đã thêm vào yêu thích"));
        } catch (e) {
            // 401: axiosClient đã báo hết phiên.
            if (e?.response?.status !== 401) toast.error("Chưa lưu được, thử lại sau");
        }
    };

    const copyLink = async () => {
        try {
            await copy(`https://www.youtube.com/watch?v=${encodeURIComponent(song.externalId)}`);
            toast.success("Đã sao chép link YouTube");
        } catch (e) {
            toast.error("Trình duyệt không cho sao chép");
        }
    };

    const item = (Icon, label, action) => (
        <button type="button" role="menuitem" tabIndex={-1} className={ITEM} onClick={run(action)}>
            <Icon aria-hidden="true"/>{label}
        </button>
    );

    return createPortal(
        // z-[70]: trên Modal (50) và khung YouTube (60), dưới toast.
        <div data-testid="song-menu-backdrop" className="fixed inset-0 z-[70]"
             onClick={(e) => e.target === e.currentTarget && onClose()}
             onContextMenu={onBackdropContextMenu}>
            <div ref={menuRef} role="menu" aria-label={`Tùy chọn bài hát ${song.title}`} tabIndex={-1}
                 onContextMenu={(e) => {
                     e.preventDefault();
                     e.stopPropagation();
                 }}
                 style={position || {left: 0, top: 0, visibility: "hidden"}}
                 className="absolute max-h-[calc(100vh-16px)] w-72 max-w-[calc(100vw-16px)] overflow-y-auto rounded-card border border-solid border-line bg-card p-2 text-ink shadow-[0_16px_40px_rgba(0,0,0,.25)] outline-none">
                <div className="flex items-center gap-3 px-2 pb-2 pt-1">
                    <CoverImage src={song.coverImageUrl} alt="" className="h-11 w-11 shrink-0 rounded-xl"/>
                    <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-bold text-ink">{song.title}</p>
                        <p className="m-0 truncate text-xs text-muted"
                           onClickCapture={(e) => e.target.closest("a") && onClose()}>
                            <ArtistLinks artists={song.artists}/>
                        </p>
                    </div>
                </div>
                <div className="border-0 border-t border-solid border-line pt-1">
                    {item(MdOutlinePlaylistPlay, "Phát tiếp theo", playNext)}
                    {item(MdOutlineQueueMusic, "Thêm vào hàng chờ", addToQueue)}
                    {item(isFavorite ? IoHeart : IoHeartOutline, isFavorite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích", toggleFavorite)}
                    {isCurrent && item(PiMicrophoneStage, "Lời bài hát", () => onOpenNowPlaying("lyrics"))}
                    {isCurrent && item(IoChatbubbleOutline, "Bình luận", () => onOpenNowPlaying("comments"))}
                    {song.album?.albumId != null && (
                        <Link role="menuitem" tabIndex={-1} className={ITEM} to={`/albums/${song.album.albumId}`} onClick={onClose}>
                            <IoAlbumsOutline aria-hidden="true"/>Xem album
                        </Link>
                    )}
                    {song.source === "YOUTUBE" && song.externalId && item(IoLinkOutline, "Sao chép link YouTube", copyLink)}
                </div>
                {song.provide && <p className="m-0 px-3 py-1 text-xs text-muted">Cung cấp bởi {song.provide}</p>}
            </div>
        </div>,
        document.body
    );
}
