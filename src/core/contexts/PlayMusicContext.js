import React, {createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";
import {toast} from "react-toastify";
import {sourceKindOf} from "../player/adapters";

const PlayMusicContext = createContext();

// Nguồn "audio" cần songUrl; nguồn khác do adapter của nó tự lo.
const hasSource = (song) => Boolean(song) && (sourceKindOf(song) !== "audio" || Boolean(song.songUrl));

// Bộ phát của nguồn (vd. YouTube nạp API qua mạng) có thể chưa sẵn sàng khi bấm phát:
// chờ tối đa chừng này rồi mới báo không phát được.
export const ADAPTER_READY_TIMEOUT_MS = 10000;

export const PlayMusicProvider = ({ children }) => {
    const [isPlayingSong, setIsPlayingSong] = useState(false);
    const [playSongList, setPlaySongList] = useState([]);
    const [albumOrPlaylistId, setAlbumOrPlaylistId] = useState(null);
    const [songIndexList, setSongIndexList] = useState(0);
    // Mảng truyền vào addSongList gần nhất; insertNext tạo playSongList mới nhưng không đổi nguồn.
    const [sourceList, setSourceList] = useState(null);
    const [adapters, setAdapters] = useState({});

    const currentSong = playSongList?.[songIndexList];
    const currentKind = sourceKindOf(currentSong);
    const player = adapters[currentKind] || null;

    // Cho các callback bất đồng bộ (promise, sự kiện adapter) đọc giá trị mới nhất.
    const latest = useRef({});
    latest.current = {isPlayingSong, currentSong, adapters, playSongList, songIndexList};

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
        setSourceList(songs);
        setPlaySongList(songs);
    };

    /** Hàng đợi hiện tại có phải được nạp từ `list` không (kể cả khi đã chèn thêm bài). */
    const isPlayingFrom = (list) => list === sourceList;

    const setAlbumPlaylistId = (id) => {
        setAlbumOrPlaylistId(id);
    }

    const toggleIsPlayingSong = (state) => {
        setIsPlayingSong(state);
        if (!state) {
            player?.pause();
            return;
        }
        if (!hasSource(currentSong)) {
            failPlayback();
            return;
        }
        // Chưa có bộ phát: giữ "đang phát" để bộ phát tự phát khi sẵn sàng (xem hiệu ứng chờ bên dưới).
        if (!player) return;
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

    /**
     * Chèn bài ngay sau bài hiện tại (danh sách trống thì phát luôn).
     * Trả "started" | "inserted" | "skipped" (bài hiện tại hoặc kế tiếp đã là bài này).
     */
    const insertNext = useCallback((song) => {
        const list = latest.current.playSongList || [];
        const index = latest.current.songIndexList;
        if (list.length === 0) {
            const only = [song];
            latest.current.playSongList = only;
            latest.current.songIndexList = 0;
            setSourceList(only);
            setPlaySongList(only);
            setSongIndexList(0);
            setIsPlayingSong(true);
            return "started";
        }
        if (list[index]?.songId === song.songId || list[index + 1]?.songId === song.songId) return "skipped";
        const next = [...list.slice(0, index + 1), song, ...list.slice(index + 1)];
        latest.current.playSongList = next;
        setPlaySongList(next);
        return "inserted";
    }, []);

    /** Nối bài vào cuối hàng đợi, giữ bài đang phát và danh sách nguồn. Đã có bài đó thì trả false. */
    const appendSong = useCallback((song) => {
        const list = latest.current.playSongList || [];
        if (!song || list.some((s) => s?.songId === song.songId)) return false;
        const next = [...list, song];
        latest.current.playSongList = next;
        setPlaySongList(next);
        return true;
    }, []);

    // Chọn bài không có nguồn (qua changeSongIndex) thì cũng báo lỗi.
    useEffect(() => {
        if (isPlayingSong && currentSong && !hasSource(currentSong)) failPlayback();
    }, [isPlayingSong, currentSong, failPlayback]);

    // Đang chờ bộ phát của nguồn sẵn sàng: quá hạn thì xử lý như lỗi phát.
    const waitingForPlayer = isPlayingSong && hasSource(currentSong) && !player;
    useEffect(() => {
        if (!waitingForPlayer) return undefined;
        const timer = setTimeout(failPlayback, ADAPTER_READY_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [waitingForPlayer, currentSong, failPlayback]);

    // Chỉ một nguồn được kêu: bộ phát không ứng với bài hiện tại luôn bị dừng.
    useLayoutEffect(() => {
        Object.entries(adapters).forEach(([kind, adapter]) => {
            if (kind !== currentKind) adapter?.pause();
        });
    }, [adapters, currentKind]);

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
            insertNext,
            appendSong,
            isPlayingFrom,
            setAlbumPlaylistId
        }}>
            {children}
        </PlayMusicContext.Provider>
    );
};

export const usePlayMusic = () => useContext(PlayMusicContext);
