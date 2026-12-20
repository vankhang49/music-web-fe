import { CiHeart, CiMenuKebab } from "react-icons/ci";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import React, { useEffect, useRef, useState } from "react";
import { AudioEngine, IconButton, MiniPlayer, nextIndex, prevIndex, randomIndex, useBreakpoint, usePlayerSettings } from "../../ui";
import * as songService from "../../core/services/SongService";
import ModalSongMenu from "../Modal/ModalSongMenu";


export function PlayMusicFooter({ callPlayLyrics, callPlayList, openMenuSongFooter }) {
    const [hasReachedHalf, setHasReachedHalf] = useState(false);  // Đánh dấu xem đã đạt đến một nửa thời gian phát thực tế chưa
    const [playTime, setPlayTime] = useState(0);  // Bộ đếm thời gian phát thực tế
    const playIntervalRef = useRef(null);
    const breakpoints = useBreakpoint();
    const {
        playSongList,
        songIndexList,
        isPlayingSong,
        audioRef,
        toggleIsPlayingSong,
        changeSongIndex
    } = usePlayMusic();

    // Hàm cập nhật lượt nghe
    const updatePlayCount = async () => {
        await songService.updateListens(playSongList[songIndexList]);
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
        if (audioRef.current) {
            const songDuration = audioRef.current.duration;
            if (playTime >= songDuration / 2 && !hasReachedHalf) {
                setHasReachedHalf(true);
                const fetchData = async ()=> {
                    await updatePlayCount(); 
                }
                fetchData();
            }
        }
    }, [playTime, audioRef, playSongList, songIndexList, hasReachedHalf]);

    // Reset lại bộ đếm và trạng thái khi chuyển sang bài hát mới
    useEffect(() => {
        setPlayTime(0);
        setHasReachedHalf(false);
    }, [songIndexList]);

    // Ngẫu nhiên / lặp / âm lượng lưu ở localStorage "audioPlayerState" (cùng dạng lvq dùng trước đây).
    const { random: isRandom, loop: loopSong } = usePlayerSettings();

    const handleChangeSong = (value) => {
        if (value === -1) {
            handleBackSong();
        } else {
            handleNextSong();
        }
    }


    const handleBackSong = () => {
        if (playSongList.length === 0) return;
        changeSongIndex(prevIndex(playSongList.length, songIndexList));
    }

    // Phát lại bài hiện tại từ đầu (danh sách chỉ có 1 bài).
    const replayCurrentSong = () => {
        if (audioRef.current) audioRef.current.currentTime = 0;
        toggleIsPlayingSong(true);
    }

    const handleNextSong = () => {
        if (playSongList.length === 0) return;
        const newIndex = nextIndex({ length: playSongList.length, current: songIndexList, random: isRandom });
        if (newIndex === songIndexList) {
            replayCurrentSong();
            return;
        }
        changeSongIndex(newIndex);
    }

    const handleChangeMusicWhenEndSong = () => {
        let newIndex;
        if (playSongList.length === 0) return;
        // Ngẫu nhiên chỉ có nghĩa khi có >= 2 bài; 1 bài thì theo chế độ lặp như bình thường.
        if (isRandom && playSongList.length > 1) {
            changeSongIndex(randomIndex(playSongList.length, songIndexList));
            return;
        }

        if (songIndexList === playSongList.length - 1) {
            if (loopSong === 1) {

            } else if (loopSong === 2) {
                changeSongIndex(0);
            } else {
                toggleIsPlayingSong(false);
            }
        } else {
            if (loopSong === 1) {

            } else {
                newIndex = (songIndexList + 1) % playSongList.length;
                changeSongIndex(newIndex);
            }
        }
    }

    const showPlayLyrics = () => {
        callPlayLyrics();
    }

    const showPlayList = () => {
        callPlayList();
    }

    const openSongMenu = () => {
        openMenuSongFooter(true);
    }

    const isCompact = breakpoints < 3; // <= 768px: chỉ ảnh, tên, phát, sau (như lvq trước đây)
    const currentSong = playSongList[songIndexList];

    return (
        <>
            <AudioEngine onEnded={handleChangeMusicWhenEndSong} />
            <MiniPlayer
                variant="bar"
                compact={isCompact}
                showToolbar={breakpoints >= 4}
                onPrev={() => handleChangeSong(-1)}
                onNext={() => handleChangeSong(1)}
                onOpenNowPlaying={isCompact ? showPlayLyrics : undefined}
                onOpenLyrics={showPlayLyrics}
                onOpenQueue={showPlayList}
                className="h-full"
                actions={
                    <>
                        <IconButton size={36} label="Yêu thích" className="bg-transparent"
                                    onClick={(e) => e.stopPropagation()}>
                            <CiHeart size={24} />
                        </IconButton>
                        {!isCompact &&
                            <IconButton size={36} label="Tùy chọn bài hát" className="bg-transparent"
                                        id={`active-song-menu-${currentSong?.songId}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openSongMenu();
                                        }}>
                                <CiMenuKebab size={22} />
                            </IconButton>
                        }
                    </>
                }
            />
        </>
    )
}
