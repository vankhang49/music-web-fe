import {useEffect} from "react";
import {toast} from "react-toastify";
import {useAuth} from "../../core/contexts/AuthContext";
import {favorites} from "../../core/favorites/favorites";
import {albumCoverOf} from "../../utils/albumCover";
import {songToast} from "./SongToast";

const LOGIN = {song: "Đăng nhập để lưu bài yêu thích", album: "Đăng nhập để lưu album yêu thích"};

/** Trạng thái yêu thích của một bài ("song") hoặc album ("album") và hàm đổi trạng thái (tự báo toast). */
export function useFavorite(kind, item) {
    const store = favorites[kind];
    const state = store.useStore();
    const {status, user} = useAuth();
    const userId = status === "authenticated" ? user?.userId : null;

    useEffect(() => {
        // Lỗi thì bỏ qua: bấm vào sẽ thử lại và báo.
        if (userId != null) store.load(userId).catch(() => {});
    }, [store, userId]);

    const isFavorite = userId != null && state.userId === userId && Boolean(state.ids?.has(store.idOf(item)));

    const toggle = async () => {
        if (userId == null) {
            toast.info(status === "guest" ? LOGIN[kind] : "Chưa kiểm tra được đăng nhập, thử lại sau");
            return;
        }
        try {
            await store.set(userId, item, !isFavorite);
            const cover = kind === "album" ? albumCoverOf(item) : item.coverImageUrl;
            toast.success(...songToast(item, isFavorite ? "Đã bỏ khỏi yêu thích" : "Đã thêm vào yêu thích", cover));
        } catch (e) {
            // 401: axiosClient đã báo hết phiên.
            if (e?.response?.status !== 401) toast.error("Chưa lưu được, thử lại sau");
        }
    };

    return {isFavorite, toggle};
}
