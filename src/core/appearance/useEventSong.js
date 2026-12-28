import {useEffect, useRef} from "react";
import {toast} from "react-toastify";
import {useAppearance} from "../contexts/AppearanceContext";
import {usePlayMusic} from "../contexts/PlayMusicContext";

// Phím không mở khoá autoplay (Escape) hoặc chỉ để di chuyển/tổ hợp phím.
const IGNORED_KEYS = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "Meta", " "]);

/** DTO bài của sự kiện là bản rút gọn: bổ sung mảng mà trình phát và các danh sách mong đợi. */
const toPlayable = (song) => ({...song, artists: song.artists || []});

/**
 * Bài của gói sự kiện được thêm vào danh sách phát ở tương tác đầu tiên sau khi popup đóng
 * (trình duyệt chỉ cho phát tiếng sau khi người dùng bấm).
 * Nghe `click` chứ không phải `pointerdown`: chuột thật có độ trễ giữa nhấn và nhả, xử lý từ lúc nhấn
 * sẽ chạy trước khi cú bấm chọn bài, rồi bị danh sách vừa chọn ghi đè. Phím Space cũng ra `click`.
 */
export function useEventSong() {
    const {event, eventActive, popupDue, songDue, markSeen} = useAppearance();
    const {insertNext} = usePlayMusic();
    const latest = useRef({});
    latest.current = {event, eventActive, popupDue, songDue, markSeen, insertNext};
    // Gói (object) đã xử lý: chặn hai tương tác liền nhau trước khi songDue kịp đổi.
    const handled = useRef(null);
    const armed = Boolean(eventActive && songDue && event?.song);

    useEffect(() => {
        if (!armed) return undefined;
        const timers = new Set();
        const run = () => {
            const now = latest.current;
            if (!now.eventActive || !now.songDue || now.popupDue || !now.event?.song) return;
            if (handled.current === now.event) return;
            handled.current = now.event;
            if (now.insertNext(toPlayable(now.event.song)) !== "skipped") {
                toast("Đã thêm bài của sự kiện vào danh sách phát");
            }
            now.markSeen({song: true});
        };
        // Chờ hết nhịp hiện tại để thấy danh sách phát sau khi cú bấm đã xử lý xong.
        const schedule = () => {
            const timer = setTimeout(() => {
                timers.delete(timer);
                run();
            }, 0);
            timers.add(timer);
        };
        const onKeyDown = (e) => {
            if (!IGNORED_KEYS.has(e.key)) schedule();
        };
        document.addEventListener("click", schedule, true);
        document.addEventListener("keydown", onKeyDown, true);
        return () => {
            document.removeEventListener("click", schedule, true);
            document.removeEventListener("keydown", onKeyDown, true);
            timers.forEach(clearTimeout);
        };
    }, [armed]);
}
