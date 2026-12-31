import React from "react";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";

export function Pagination({ page, totalPages, onChange, className }) {
  if (!totalPages || totalPages <= 1) return null;
  const count = Math.min(5, totalPages);
  let start = Math.max(1, page - 2);
  start = Math.min(start, totalPages - count + 1);
  const pages = Array.from({ length: count }, (_, i) => start + i);
  return (
    <nav aria-label="Phân trang" className={cn("flex items-center justify-center gap-2", className)}>
      <IconButton label="Trang trước" size={36} disabled={page <= 1} onClick={() => onChange(page - 1)}>‹</IconButton>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          aria-current={p === page ? "page" : undefined}
          onClick={() => onChange(p)}
          className={cn("h-9 min-w-9 rounded-full px-3 text-sm font-bold", p === page ? "bg-acc text-on-acc" : "bg-soft text-ink")}
        >
          {p}
        </button>
      ))}
      <IconButton label="Trang sau" size={36} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>›</IconButton>
    </nav>
  );
}
