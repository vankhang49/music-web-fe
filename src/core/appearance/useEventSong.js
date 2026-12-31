import {useEffect, useRef} from "react";
import {toast} from "react-toastify";
import {useAppearance} from "../contexts/AppearanceContext";
import {usePlayMusic} from "../contexts/PlayMusicContext";

// Phím không mở khoá autoplay (Escape) hoặc chỉ để di chuyển/tổ hợp phím.
const IGNORED_KEYS = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "Meta", " "]);

/** DTO bài của sự kiện là bản rút gọn: bổ sung mảng mà trình phát và các danh sách mong đợi. */
const toPlayable = (song) => ({...song, artists: song.artists || []});

/** Trong khoảng này, hàng đợi bị thay mà bài sự kiện chưa được phát thì chèn lại. */
const REINSERT_WINDOW = 30_000;

/** Đang gõ chữ hoặc bấm tổ hợp phím (Ctrl+C...) thì không phải tương tác để phát nhạc. */
const isTypingKey = (e) => e.ctrlKey || e.metaKey || e.altKey
    || Boolean(e.target.closest?.("input, textarea, select, [contenteditable]:not([contenteditable='false'])"));

/**
 * Bài của gói sự kiện được thêm vào danh sách phát ở tương tác đầu tiên sau khi popup đóng
 * (trình duyệt chỉ cho phát tiếng sau khi người dùng bấm).
 * Nghe `click` chứ không phải `pointerdown`: chuột thật có độ trễ giữa nhấn và nhả, xử lý từ lúc nhấn
 * sẽ chạy trước khi cú bấm chọn bài, rồi bị danh sách vừa chọn ghi đè. Phím Space cũng ra `click`.
 */
export function useEventSong() {
    const {event, eventActive, popupDue, songDue, markSeen} = useAppearance();
    const {insertNext, playSongList, songIndexList} = usePlayMusic();
    // Bài đã chèn nhưng chưa được phát: {song, timer}.
    const pending = useRef(null);
    const currentId = playSongList[songIndexList]?.songId;
    const latest = useRef({});
    latest.current = {event, eventActive, popupDue, songDue, markSeen, insertNext};
    // Gói (object) đã xử lý: chặn hai tương tác liền nhau trước khi songDue kịp đổi.
    const handled = useRef(null);
    const armed = Boolean(eventActive && songDue && event?.song);

    const forget = () => {
        clearTimeout(pending.current?.timer);
        pending.current = null;
    };
    useEffect(() => forget, []);

    // Cú bấm chọn bài phải tải (hoặc kết quả tìm kiếm) thay cả hàng đợi sau khi đã chèn: chèn lại, một lần.
    useEffect(() => {
        const waiting = pending.current;
        if (!waiting) return;
        const {songId} = waiting.song;
        if (currentId === songId) {
            forget();
        } else if (playSongList.length > 0 && !playSongList.some((s) => s.songId === songId)) {
            // Danh sách rỗng thì chờ tiếp: chèn vào đó sẽ tự phát nhạc.
            forget();
            if (latest.current.eventActive) latest.current.insertNext(waiting.song);
        }
    }, [playSongList, currentId]);

    useEffect(() => {
        if (!armed) return undefined;
        const timers = new Set();
        const run = () => {
            const now = latest.current;
            if (!now.eventActive || !now.songDue || now.popupDue || !now.event?.song) return;
            if (handled.current === now.event) return;
            handled.current = now.event;
            const song = toPlayable(now.event.song);
            forget();
            if (now.insertNext(song) !== "skipped") {
                toast("Đã thêm bài của sự kiện vào danh sách phát");
                pending.current = {song, timer: setTimeout(forget, REINSERT_WINDOW)};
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
            if (!IGNORED_KEYS.has(e.key) && !isTypingKey(e)) schedule();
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
