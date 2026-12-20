import React, { useRef } from "react";
import { cn } from "../cn";

const clamp = (n) => Math.min(1, Math.max(0, n));

export function ProgressBar({ value = 0, onSeek, className, label = "Tiến độ" }) {
  const ref = useRef(null);
  const v = clamp(value);
  const seekAt = (clientX) => {
    if (!onSeek || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (!r.width) return;
    onSeek(clamp((clientX - r.left) / r.width));
  };
  const onKeyDown = (e) => {
    if (!onSeek) return;
    const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
    if (step) { e.preventDefault(); onSeek(clamp(v + step)); }
    else if (e.key === "Home") { e.preventDefault(); onSeek(0); }
    else if (e.key === "End") { e.preventDefault(); onSeek(1); }
  };
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      onClick={(e) => seekAt(e.clientX)}
      onKeyDown={onKeyDown}
      className={cn("group flex h-4 cursor-pointer items-center", className)}
    >
      <div className="h-1 w-full overflow-hidden rounded-full bg-soft">
        <div className="h-full rounded-full bg-acc" style={{ width: `${v * 100}%` }} />
      </div>
    </div>
  );
}
