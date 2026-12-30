import {useEffect, useRef} from "react";
import {usePlayMusic} from "../contexts/PlayMusicContext";
import {useAuth} from "../contexts/AuthContext";
import * as catalogService from "../services/CatalogService";

/**
 * Tự nối bài từ "Thêm từ kho nhạc" khi hàng đợi sắp hết.
 * Khi người dùng phát một bài từ kho nhạc / tìm kiếm, nơi đó ghi nhớ {queue, tracks}: queue là mảng đã nạp
 * vào hàng đợi, tracks là các bài kho nhạc (iTunes) còn lại. Lúc đang phát bài cuối của đúng hàng đợi đó,
 * thêm MỘT bài kế tiếp vào kho (mỗi lần tốn một lượt tìm YouTube) rồi nối vào cuối hàng đợi.
 */
const MAX_ATTEMPTS = 2; // mỗi lượt: bài thêm được đã có trong hàng đợi thì thử thêm tối đa một bài nữa
const STOP_STATUSES = [401, 403, 429, 503]; // hết đăng nhập / hết hạn mức / máy chủ lỗi: dừng tự thêm

let continuation = null;

export const setContinuation = (queue, tracks) => {
    const list = (Array.isArray(tracks) ? tracks : []).filter((t) => t?.itunesTrackId != null);
    continuation = Array.isArray(queue) && list.length ? {queue, tracks: list} : null;
};
export const getContinuation = () => continuation;
export const clearContinuation = () => {
    continuation = null;
};

export function useCatalogAutofill() {
    const play = usePlayMusic();
    const {status} = useAuth();
    const playRef = useRef(play);
    playRef.current = play;
    const busy = useRef(false);

    const {playSongList, songIndexList} = play;
    const length = playSongList?.length || 0;

    useEffect(() => {
        const c = continuation;
        if (!c) return;
        if (!playRef.current.isPlayingFrom(c.queue)) {
            // Người dùng đã chuyển sang danh sách khác.
            clearContinuation();
            return;
        }
        if (status !== "authenticated" || busy.current || length === 0 || songIndexList < length - 1) return;

        busy.current = true;
        (async () => {
            for (let attempt = 0; attempt < MAX_ATTEMPTS && continuation === c && c.tracks.length; attempt++) {
                const next = c.tracks.shift();
                try {
                    const song = await catalogService.addTrack(next.itunesTrackId);
                    if (continuation !== c || !playRef.current.isPlayingFrom(c.queue)) return;
                    if (song?.songId && playRef.current.appendSong(song)) return;
                } catch (e) {
                    if (STOP_STATUSES.includes(e?.response?.status)) {
                        if (continuation === c) clearContinuation();
                        return;
                    }
                    // Bài này không tìm được bản phát: bỏ qua, thử bài sau.
                }
            }
            if (continuation === c && c.tracks.length === 0) clearContinuation();
        })().finally(() => {
            busy.current = false;
        });
    }, [songIndexList, length, status]);
}
