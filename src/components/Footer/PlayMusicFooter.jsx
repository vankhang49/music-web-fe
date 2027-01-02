import { CiMenuKebab } from "react-icons/ci";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import React, { useEffect, useRef, useState } from "react";
import { AudioEngine, IconButton, MiniPlayer, useMediaQuery, usePlayerControls, WIDE_QUERY } from "../../ui";
import {FavoriteButton} from "../Favorite/FavoriteButton";
import {useSongMenu} from "../SongMenu/SongMenuContext";
import * as songService from "../../core/services/SongService";


/**
 * Trình phát của khung app: thẻ <audio> duy nhất (AudioEngine) + MiniPlayer theo biến thể AppShell chọn.
 * Luôn mount (kể cả khi danh sách rỗng) để audio không bị gỡ khi đổi trang hay đổi breakpoint.
 */
export function PlayMusicFooter({ variant = "bar", onOpenNowPlaying, onOpenLyrics, onOpenQueue, hasAside = false }) {
    const [hasReachedHalf, setHasReachedHalf] = useState(false);  // Đánh dấu xem đã đạt đến một nửa thời gian phát thực tế chưa
    const [playTime, setPlayTime] = useState(0);  // Bộ đếm thời gian phát thực tế
    const playIntervalRef = useRef(null);
    const isWide = useMediaQuery(WIDE_QUERY);
    const {
        playSongList,
        songIndexList,
        isPlayingSong,
        player,
    } = usePlayMusic();

    // Hàm cập nhật lượt nghe
    const updatePlayCount = async () => {
        // API nhận songId (số), không phải cả đối tượng bài hát.
        const songId = playSongList?.[songIndexList]?.songId;
        if (songId === undefined || songId === null) return;
        await songService.updateListens(songId);
    };

    // Hàm bắt đầu bộ đếm thời gian phát thực tế
    const startCountingPlayTime = () => {
        if (!playIntervalRef.current) {
            playIntervalRef.current = setInterval(() => {
                setPlayTime(prevTime => prevTime + 1);
            }, 1000); // Tính thời gian phát theo giây
        }
    };

    const stopCountingPlayTime = () => {
        if (playIntervalRef.current) {
            clearInterval(playIntervalRef.current);
            playIntervalRef.current = null;
        }
    };

    // Theo dõi khi bài hát phát hoặc tạm dừng để cập nhật bộ đếm thời gian
    useEffect(() => {
        if (isPlayingSong) {
            startCountingPlayTime();
        } else {
            stopCountingPlayTime();
        }

        return () => stopCountingPlayTime(); // Dừng khi component unmount
    }, [isPlayingSong]);

    // Khi tổng thời gian phát lớn hơn hoặc bằng nửa bài hát thì cập nhật lượt nghe
    useEffect(() => {
        if (player) {
            const songDuration = player.getDuration(); // 0 khi chưa biết
            if (songDuration > 0 && playTime >= songDuration / 2 && !hasReachedHalf) {
                setHasReachedHalf(true);
                const fetchData = async ()=> {
                    await updatePlayCount(); 
                }
                fetchData();
            }
        }
    }, [playTime, player, playSongList, songIndexList, hasReachedHalf]);

    // Reset lại bộ đếm và trạng thái khi chuyển sang bài hát mới
    useEffect(() => {
        setPlayTime(0);
        setHasReachedHalf(false);
    }, [songIndexList]);

    // Bài trước / bài sau / hết bài: dùng chung với NowPlaying.
    const { prev, next, onEnded } = usePlayerControls();
    const currentSong = playSongList[songIndexList];
    const isBar = variant === "bar";
    const openSongMenu = useSongMenu();
    const openMenu = (e) => openSongMenu(e, currentSong);

    return (
        <>
            <AudioEngine onEnded={onEnded} />
            {currentSong &&
                <MiniPlayer
                    variant={variant}
                    showToolbar={isWide}
                    onPrev={prev}
                    onNext={next}
                    onOpenNowPlaying={onOpenNowPlaying}
                    onOpenLyrics={onOpenLyrics}
                    onOpenQueue={onOpenQueue}
                    className={isBar ? "rounded-card bg-card px-5 py-3" : undefined}
                    onContextMenu={openMenu}
                    actions={
                        <>
                            {/* Cột phải trang chủ đã có nút tim; thanh phát ở đó hẹp, để chỗ cho tên bài. */}
                            {!(isBar && isWide && hasAside) && <FavoriteButton item={currentSong} className="bg-transparent"/>}
                            {isBar &&
                                <IconButton size={36} label="Tùy chọn bài hát" className="bg-transparent"
                                            id={`active-song-menu-${currentSong?.songId}`}
                                            onClick={openMenu}>
                                    <CiMenuKebab size={22} />
                                </IconButton>
                            }
                        </>
                    }
                />
            }
        </>
    )
}
