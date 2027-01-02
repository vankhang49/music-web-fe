import {useEffect, useReducer, useRef} from "react";

// Danh sách công khai (mới phát hành, bảng xếp hạng...) ít đổi: giữ trong bộ nhớ tới khi tải lại trang web.
const FRESH_MS = 30 * 60 * 1000;
const EMPTY = [];
const cache = new Map();

/**
 * Danh sách theo `key`; rỗng khi đang tải hoặc tải lỗi. Quay lại trang thì hiện ngay danh sách đã có, không gọi API;
 * quá 30 phút vẫn hiện ngay rồi cập nhật ngầm. Lỗi và danh sách rỗng không được giữ, lần sau sẽ tải lại.
 */
export function useCachedList(key, load) {
    const [, rerender] = useReducer((n) => n + 1, 0);
    const loadRef = useRef(load);
    loadRef.current = load;

    useEffect(() => {
        const entry = cache.get(key);
        if (entry && Date.now() - entry.at < FRESH_MS) return undefined;
        let alive = true;
        Promise.resolve(loadRef.current()).then((list) => {
            if (!Array.isArray(list) || list.length === 0) return;
            cache.set(key, {list, at: Date.now()});
            if (alive) rerender();
        }).catch(() => {});
        return () => {
            alive = false;
        };
    }, [key]);

    return cache.get(key)?.list || EMPTY;
}

/** Vừa có bài/album mới: lần mở trang tới sẽ tải lại. Danh sách đang hiện giữ nguyên. */
export const expireCachedLists = () => cache.forEach((entry) => {
    entry.at = -Infinity;
});

export const resetCachedLists = () => cache.clear();
