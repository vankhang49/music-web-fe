import React from "react";
import { cn } from "../cn";

export function Slider({ value, min = 0, max = 1, step = 0.01, onChange, label, className }) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange && onChange(Number(e.target.value))}
      className={cn("h-1 w-full cursor-pointer accent-[var(--acc)]", className)}
    />
  );
}
