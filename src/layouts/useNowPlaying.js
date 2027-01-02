import {useEffect, useRef} from "react";
import {useLocation, useNavigate} from "react-router-dom";

/**
 * Màn Đang phát là một mục trong lịch sử trình duyệt (location.state.nowPlaying = tab):
 * nút Back hoặc vuốt lùi chỉ đóng màn này, trang bên dưới giữ nguyên. Sang trang khác thì màn tự đóng.
 */
export function useNowPlaying(hasSong) {
    const location = useLocation();
    const navigate = useNavigate();
    const tab = location.state?.nowPlaying;
    const closing = useRef(false);

    const replaceTab = (nowPlaying, replace) => navigate(
        {pathname: location.pathname, search: location.search, hash: location.hash},
        {replace, state: {...location.state, nowPlaying}});

    useEffect(() => {
        closing.current = false;
    }, [location.key]);

    // Tải lại trang web thì hàng đợi trống: bỏ dấu đang mở, kẻo chọn bài sau đó màn này tự bật lên.
    useEffect(() => {
        if (tab && !hasSong) replaceTab(undefined, true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, hasSong]);

    return {
        open: Boolean(tab) && hasSong,
        tab: tab || "lyrics",
        request: location.key,
        openNowPlaying: (next = "lyrics") => replaceTab(next, Boolean(tab)),
        closeNowPlaying: () => {
            // Bấm đúp không được lùi hai trang.
            if (!tab || closing.current) return;
            closing.current = true;
            navigate(-1);
        },
    };
}
