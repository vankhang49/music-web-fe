/**
 * Gây khó cho việc mở DevTools: chặn phím tắt và menu chuột phải của trình duyệt.
 * Chỉ là rào cản nhẹ: trang web không thể cấm hẳn (vẫn mở được từ menu trình duyệt), nên không được
 * dựa vào đây để giữ bí mật; mọi kiểm tra quyền phải nằm ở máy chủ.
 */

// Dùng code (vị trí phím) vì key đổi theo bộ gõ và theo Option trên máy Mac.
const PANEL_KEYS = new Set(["KeyI", "KeyJ", "KeyC", "KeyK"]);

export function isDevtoolsShortcut({code, key, ctrlKey, shiftKey, altKey, metaKey}) {
    if (code === "F12" || key === "F12") return true;
    if (ctrlKey && !altKey && !metaKey) return shiftKey ? PANEL_KEYS.has(code) : code === "KeyU";
    if (metaKey && altKey && !ctrlKey) return PANEL_KEYS.has(code) || code === "KeyU";
    return false;
}

const EDITABLE = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

const onKeyDown = (e) => {
    if (!isDevtoolsShortcut(e)) return;
    e.preventDefault();
    e.stopPropagation();
};

const onContextMenu = (e) => {
    // Ô nhập giữ menu gốc để dán, sửa chính tả. Cảm ứng: chặn sẽ làm hỏng chọn chữ, mà điện thoại không có DevTools.
    if (e.pointerType === "touch" || e.target.closest?.(EDITABLE)) return;
    e.preventDefault();
};

/** Bật chặn; trả hàm gỡ. */
export function installDevtoolsGuard() {
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("contextmenu", onContextMenu);
    return () => {
        window.removeEventListener("keydown", onKeyDown, true);
        document.removeEventListener("contextmenu", onContextMenu);
    };
}
