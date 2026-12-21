import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";

const SIZE = { md: "max-w-lg", lg: "max-w-3xl", full: "max-w-none w-[calc(100vw-32px)] h-[calc(100vh-32px)]" };

// Ngăn xếp modal đang mở: chỉ modal trên cùng nhận Esc; khóa cuộn theo số modal mở.
const stack = [];
let savedOverflow = "";
let listening = false;
const onKey = (e) => {
  if (e.key === "Escape" && stack.length) stack[stack.length - 1].close();
};
if (typeof document !== "undefined" && !listening) {
  document.addEventListener("keydown", onKey);
  listening = true;
}

export function Modal({ open, onClose, title, label, size = "md", children, className }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const token = {};
    if (stack.length === 0) savedOverflow = document.body.style.overflow;
    stack.push({ token, close: () => onCloseRef.current && onCloseRef.current() });
    document.body.style.overflow = "hidden";
    if (dialogRef.current) dialogRef.current.focus();
    return () => {
      const i = stack.findIndex((m) => m.token === token);
      if (i >= 0) stack.splice(i, 1);
      if (stack.length === 0) document.body.style.overflow = savedOverflow;
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      data-testid="modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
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
          <div className="mb-4 flex items-center justify-between gap-4">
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
