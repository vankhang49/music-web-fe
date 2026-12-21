import {useEffect, useState} from "react";

export const RECENT_LIMIT = 8;

/** Đưa bài vừa phát lên đầu, bỏ trùng theo songId, tối đa `limit` bài. Không đổi mảng gốc. */
export function pushRecent(list, song, limit = RECENT_LIMIT) {
    if (!song || song.songId == null) return list;
    return [song, ...list.filter((s) => s.songId !== song.songId)].slice(0, limit);
}

/** Các bài đã phát trong phiên trình duyệt này (chỉ trong bộ nhớ), mới nhất trước. */
export function useRecentlyPlayed(currentSong) {
    const [recent, setRecent] = useState([]);
    const id = currentSong?.songId;
    useEffect(() => {
        if (currentSong) setRecent((list) => pushRecent(list, currentSong));
        // chỉ theo dõi khi đổi bài
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    return recent;
}
