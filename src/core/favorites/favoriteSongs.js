import {useSyncExternalStore} from "react";
import * as favoriteService from "../services/FavoriteService";

/**
 * Bài yêu thích của người đang đăng nhập, dùng chung cho menu bài hát và trang Yêu thích.
 * ids: null khi chưa biết. removed: bài vừa bỏ thích ở trang này, để danh sách đang hiện ẩn đi ngay.
 * API danh sách bài là công khai, không biết ai đang xem, nên không dựa vào userFavoriteStatus của bài.
 */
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

export const useFavoriteSongs = () => useSyncExternalStore(subscribe, getState);

/** Hỏi máy chủ một lần cho mỗi người dùng; lỗi thì ném ra và lần gọi sau thử lại. */
export function loadFavoriteSongs(userId) {
    if (state.userId !== userId) {
        pending = null;
        emit(emptyState(userId));
    }
    if (state.ids) return Promise.resolve();
    if (!pending) {
        const request = favoriteService.getFavoriteSongIds()
            .then((ids) => {
                if (state.userId === userId) emit({...state, ids: new Set(ids)});
            })
            .finally(() => {
                if (pending === request) pending = null;
            });
        pending = request;
    }
    return pending;
}

const withFavorite = (songId, on) => {
    const ids = new Set(state.ids);
    const removed = new Set(state.removed);
    if (on) {
        ids.add(songId);
        removed.delete(songId);
    } else {
        ids.delete(songId);
        removed.add(songId);
    }
    return {...state, ids, removed};
};

/**
 * Đặt bài thành yêu thích (on) hoặc bỏ. Đã đúng trạng thái thì không gửi gì:
 * máy chủ thêm một dòng mới mỗi lần gọi nên gửi lại sẽ bị trùng.
 * Đổi giao diện trước, máy chủ báo lỗi thì trả lại như cũ rồi ném lỗi.
 */
export async function setFavoriteSong(userId, song, on) {
    await loadFavoriteSongs(userId);
    if (state.userId !== userId || !state.ids || state.ids.has(song.songId) === on) return;
    emit(withFavorite(song.songId, on));
    try {
        await (on ? favoriteService.addFavoriteSong(song) : favoriteService.removeFavoriteSong(song));
    } catch (e) {
        if (state.userId === userId && state.ids) emit(withFavorite(song.songId, !on));
        throw e;
    }
}

export const __resetFavoriteSongs = () => {
    pending = null;
    emit(emptyState());
};
