import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";

const SIZE = { md: "max-w-lg", lg: "max-w-3xl", full: "max-w-none w-[calc(100vw-32px)] h-[calc(100vh-32px)]" };

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(",");
const focusables = (root) => (root ? Array.from(root.querySelectorAll(FOCUSABLE)) : []);

// Giữ Tab/Shift+Tab xoay vòng trong dialog (focus trap cơ bản).
const trapTab = (e, dialog) => {
  if (!dialog) return;
  const items = focusables(dialog);
  if (items.length === 0) {
    e.preventDefault();
    dialog.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const inside = dialog.contains(active);
  if (e.shiftKey && (!inside || active === first || active === dialog)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (!inside || active === last)) {
    e.preventDefault();
    first.focus();
  }
};

// Ngăn xếp modal đang mở: chỉ modal trên cùng nhận Esc/Tab; khóa cuộn theo số modal mở.
const stack = [];
let savedOverflow = "";
let listening = false;
const onKey = (e) => {
  if (!stack.length) return;
  const top = stack[stack.length - 1];
  if (e.key === "Escape") top.close();
  else if (e.key === "Tab") trapTab(e, top.dialog());
};
if (typeof document !== "undefined" && !listening) {
  document.addEventListener("keydown", onKey);
  listening = true;
}

/** aboveVideo: hộp thoại mở từ màn Đang phát, phải nằm trên khung YouTube (z 60). */
export function Modal({ open, onClose, title, label, size = "md", aboveVideo = false, children, className, backdropClassName }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Ghi lại phần tử đang có focus ngay lúc render mở modal, trước khi autoFocus của con lấy mất.
  const openerRef = useRef(null);
  const wasOpenRef = useRef(false);
  if (open && !wasOpenRef.current && typeof document !== "undefined") openerRef.current = document.activeElement;
  wasOpenRef.current = Boolean(open);

  useEffect(() => {
    if (!open) return undefined;
    const token = {};
    if (stack.length === 0) savedOverflow = document.body.style.overflow;
    stack.push({ token, close: () => onCloseRef.current && onCloseRef.current(), dialog: () => dialogRef.current });
    document.body.style.overflow = "hidden";
    const dialog = dialogRef.current;
    const opener = openerRef.current;
    // Con đã tự autoFocus thì giữ; nếu không thì focus phần tử đầu tiên của nội dung,
    // rồi đến nút Đóng ở tiêu đề, cuối cùng là chính dialog.
    if (dialog && !dialog.contains(document.activeElement)) {
      const items = focusables(dialog);
      const target = items.find((el) => !el.closest("[data-modal-header]")) || items[0] || dialog;
      target.focus();
    }
    return () => {
      const i = stack.findIndex((m) => m.token === token);
      if (i >= 0) stack.splice(i, 1);
      if (stack.length === 0) document.body.style.overflow = savedOverflow;
      if (opener && opener !== document.body && opener.isConnected && typeof opener.focus === "function") opener.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      data-testid="modal-backdrop"
      className={cn("fixed inset-0 flex items-center justify-center bg-black/50 p-4", aboveVideo ? "z-[70]" : "z-50", backdropClassName)}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={label || (typeof title === "string" ? title : undefined)}
        tabIndex={-1}
        className={cn("relative flex max-h-full w-full flex-col overflow-auto rounded-card bg-card p-6 text-ink outline-none", SIZE[size], className)}
      >
        {title && (
          <div data-modal-header className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <IconButton label="Đóng" size={36} onClick={() => onClose && onClose()}>×</IconButton>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}
