import {useEffect, useLayoutEffect, useRef} from "react";
import {useLocation, useNavigationType} from "react-router-dom";

const WAIT_MS = 5000;
const USER_INPUT = ["wheel", "touchstart", "pointerdown", "keydown"];

/**
 * Nhớ vị trí cuộn của từng mục lịch sử: Back/Forward về đúng chỗ cũ, mở trang mới thì về đầu trang.
 * Desktop cuộn trong <main> (mainRef), mobile cuộn cả trang.
 */
export function useScrollMemory(mainRef) {
    const {key, pathname} = useLocation();
    const navigationType = useNavigationType();
    const positions = useRef(new Map());
    const current = useRef({key, pathname});
    // Hàm hủy khi đang chờ nội dung tải đủ dài để cuộn tới chỗ cũ
    const cancel = useRef(null);

    const scroller = () => (mainRef.current?.closest('[data-shell="desktop"]') ? mainRef.current : document.scrollingElement);

    useEffect(() => {
        const onScroll = (e) => {
            if (cancel.current || (e.target !== document && e.target !== mainRef.current)) return;
            positions.current.set(current.current.key, scroller()?.scrollTop || 0);
        };
        document.addEventListener("scroll", onScroll, true);
        // Trình duyệt chỉ tự khôi phục khi tải lại trang; chuyển trang trong ứng dụng thì do hook này lo.
        const setRestoration = (value) => () => {
            window.history.scrollRestoration = value;
        };
        const manual = setRestoration("manual");
        const auto = setRestoration("auto");
        manual();
        window.addEventListener("pagehide", auto);
        window.addEventListener("pageshow", manual);
        return () => {
            document.removeEventListener("scroll", onScroll, true);
            window.removeEventListener("pagehide", auto);
            window.removeEventListener("pageshow", manual);
            auto();
            cancel.current?.();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useLayoutEffect(() => {
        const previous = current.current;
        if (previous.key === key) return;
        current.current = {key, pathname};
        const el = scroller();
        if (!el) return;
        // Cùng trang (mở/đóng màn Đang phát, đổi bộ lọc): không động tới vị trí cuộn.
        if (previous.pathname === pathname) {
            if (!cancel.current) positions.current.set(key, el.scrollTop);
            return;
        }
        cancel.current?.();
        const target = navigationType === "POP" ? positions.current.get(key) || 0 : 0;
        el.scrollTop = target;
        if (Math.abs(el.scrollTop - target) < 2) return;

        // Trang còn đang tải, chưa đủ dài: thử lại tới khi đủ, hết giờ hoặc người dùng tự thao tác.
        let frame;
        const until = Date.now() + WAIT_MS;
        const stop = () => {
            cancelAnimationFrame(frame);
            USER_INPUT.forEach((type) => window.removeEventListener(type, stop, true));
            cancel.current = null;
        };
        const retry = () => {
            el.scrollTop = target;
            if (Math.abs(el.scrollTop - target) < 2 || Date.now() > until) stop();
            else frame = requestAnimationFrame(retry);
        };
        USER_INPUT.forEach((type) => window.addEventListener(type, stop, {capture: true, passive: true}));
        cancel.current = stop;
        frame = requestAnimationFrame(retry);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
}
