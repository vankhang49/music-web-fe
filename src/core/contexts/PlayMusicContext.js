import React, {createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";
import {toast} from "react-toastify";
import {sourceKindOf} from "../player/adapters";

const PlayMusicContext = createContext();

// Nguồn "audio" cần songUrl; nguồn khác do adapter của nó tự lo.
const hasSource = (song) => Boolean(song) && (sourceKindOf(song) !== "audio" || Boolean(song.songUrl));

export const PlayMusicProvider = ({ children }) => {
    const [isPlayingSong, setIsPlayingSong] = useState(false);
    const [playSongList, setPlaySongList] = useState([]);
    const [albumOrPlaylistId, setAlbumOrPlaylistId] = useState(null);
    const [songIndexList, setSongIndexList] = useState(0);
    const [adapters, setAdapters] = useState({});

    const currentSong = playSongList?.[songIndexList];
    const player = adapters[sourceKindOf(currentSong)] || null;

    // Cho các callback bất đồng bộ (promise, sự kiện adapter) đọc giá trị mới nhất.
    const latest = useRef({});
    latest.current = {isPlayingSong, currentSong, adapters};

    const registerAdapter = useCallback((kind, adapter) => {
        setAdapters((prev) => ({...prev, [kind]: adapter}));
    }, []);

    const failPlayback = useCallback(() => {
        latest.current.isPlayingSong = false;
        setIsPlayingSong(false);
        // Dừng cả bài trước còn đang kêu khi bài mới không phát được.
        Object.values(latest.current.adapters).forEach((a) => a?.pause());
        toast.error("Không phát được bài này", {toastId: "play-error"});
    }, []);

    const addSongList = (songs) => {
        setPlaySongList(songs);
    };

    const setAlbumPlaylistId = (id) => {
        setAlbumOrPlaylistId(id);
    }

    const toggleIsPlayingSong = (state) => {
        setIsPlayingSong(state);
        if (!state) {
            player?.pause();
            return;
        }
        if (!player || !hasSource(currentSong)) {
            failPlayback();
            return;
        }
        player.play().catch((err) => {
            // AbortError: play() bị ngắt do đổi bài nhanh. Lỗi của bài đã bỏ qua cũng không báo.
            if (err?.name === "AbortError" || latest.current.currentSong !== currentSong) return;
            failPlayback();
        });
    };

    const changeSongIndex = (index) => {
        setSongIndexList(index);
        setIsPlayingSong(true);
    };

    // Chọn bài không có nguồn (qua changeSongIndex) thì cũng báo lỗi.
    // Bộ phát YouTube có thể chưa sẵn sàng nên ở đây không xét player null.
    useEffect(() => {
        if (isPlayingSong && currentSong && !hasSource(currentSong)) failPlayback();
    }, [isPlayingSong, currentSong, failPlayback]);

    // Nút phát theo đúng bộ phát đang hoạt động (kể cả khi bị dừng từ bên ngoài app).
    useLayoutEffect(() => {
        if (!player) return undefined;
        // Sự kiện đến muộn (không còn khớp trạng thái thật) thì bỏ qua.
        const offs = [
            player.on("play", () => !player.isPaused() && setIsPlayingSong(true)),
            player.on("pause", () => player.isPaused() && setIsPlayingSong(false)),
            player.on("error", () => latest.current.isPlayingSong && failPlayback()),
        ];
        return () => offs.forEach((off) => off());
    }, [player, failPlayback]);

    return (
        <PlayMusicContext.Provider value={{
            isPlayingSong,
            playSongList,
            songIndexList,
            player,
            registerAdapter,
            albumOrPlaylistId,
            addSongList,
            toggleIsPlayingSong,
            changeSongIndex,
            setAlbumPlaylistId
        }}>
            {children}
        </PlayMusicContext.Provider>
    );
};

export const usePlayMusic = () => useContext(PlayMusicContext);
