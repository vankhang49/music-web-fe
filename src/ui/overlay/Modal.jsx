import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";

const SIZE = { md: "max-w-lg", lg: "max-w-3xl", full: "max-w-none w-[calc(100vw-32px)] h-[calc(100vh-32px)]" };

export function Modal({ open, onClose, title, size = "md", children, className }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onCloseRef.current && onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    if (dialogRef.current) dialogRef.current.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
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
        aria-label={typeof title === "string" ? title : undefined}
        tabIndex={-1}
        className={cn("relative flex max-h-full w-full flex-col overflow-auto rounded-card bg-card p-6 text-ink outline-none", SIZE[size], className)}
      >
        {title && (
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <IconButton label="Đóng" size={36} onClick={onClose}>×</IconButton>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}
