import {useSyncExternalStore} from "react";
import * as favoriteService from "../services/FavoriteService";

/**
 * Mục yêu thích của người đang đăng nhập, dùng chung cho nút tim, menu bài hát và trang Yêu thích.
 * ids: null khi chưa biết. removed: mục vừa bỏ thích ở trang này, để danh sách đang hiện ẩn đi ngay.
 * API danh sách là công khai, không biết ai đang xem, nên không dựa vào userFavoriteStatus.
 */
const createFavorites = ({idOf, fetchIds, add, remove}) => {
    const emptyState = (userId = null) => ({userId, ids: null, removed: new Set()});

    let state = emptyState();
    let pending = null;
    const listeners = new Set();

    const emit = (next) => {
        state = next;
        listeners.forEach((listener) => listener());
    };
    const subscribe = (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    };
    const getState = () => state;

    /** Hỏi máy chủ một lần cho mỗi người dùng; lỗi thì ném ra và lần gọi sau thử lại. */
    const load = (userId) => {
        if (state.userId !== userId) {
            pending = null;
            emit(emptyState(userId));
        }
        if (state.ids) return Promise.resolve();
        if (!pending) {
            const request = fetchIds()
                .then((ids) => {
                    if (state.userId === userId) emit({...state, ids: new Set(ids)});
                })
                .finally(() => {
                    if (pending === request) pending = null;
                });
            pending = request;
        }
        return pending;
    };

    const withFavorite = (id, on) => {
        const ids = new Set(state.ids);
        const removed = new Set(state.removed);
        if (on) {
            ids.add(id);
            removed.delete(id);
        } else {
            ids.delete(id);
            removed.add(id);
        }
        return {...state, ids, removed};
    };

    /**
     * Đặt thành yêu thích (on) hoặc bỏ. Đã đúng trạng thái thì không gửi gì:
     * máy chủ thêm một dòng mới mỗi lần gọi nên gửi lại sẽ bị trùng.
     * Đổi giao diện trước, máy chủ báo lỗi thì trả lại như cũ rồi ném lỗi.
     */
    const set = async (userId, item, on) => {
        await load(userId);
        const id = idOf(item);
        if (state.userId !== userId || !state.ids || state.ids.has(id) === on) return;
        emit(withFavorite(id, on));
        try {
            await (on ? add(item) : remove(item));
        } catch (e) {
            if (state.userId === userId && state.ids) emit(withFavorite(id, !on));
            throw e;
        }
    };

    return {
        idOf,
        load,
        set,
        useStore: () => useSyncExternalStore(subscribe, getState),
        reset: () => {
            pending = null;
            emit(emptyState());
        },
    };
};

export const favorites = {
    song: createFavorites({
        idOf: (song) => song.songId,
        fetchIds: () => favoriteService.getFavoriteSongIds(),
        add: (song) => favoriteService.addFavoriteSong(song),
        remove: (song) => favoriteService.removeFavoriteSong(song),
    }),
    album: createFavorites({
        idOf: (album) => album.albumId,
        fetchIds: () => favoriteService.getFavoriteAlbumIds(),
        add: (album) => favoriteService.addFavoriteAlbum(album),
        remove: (album) => favoriteService.removeFavoriteAlbum(album),
    }),
};
