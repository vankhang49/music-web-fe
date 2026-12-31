import React from "react";
import { Link } from "react-router-dom";
import { cn } from "../cn";

/** Logo chữ "m." của mockup D, bấm về trang chủ. */
export function Logo({ size = 56, className }) {
  return (
    <Link
      to="/"
      aria-label="Music"
      className={cn("flex shrink-0 items-center justify-center bg-ink font-black text-bg no-underline", className)}
      style={{ width: size, height: size, borderRadius: size * 0.36, fontSize: size * 0.43, letterSpacing: "-.06em" }}
    >
      m<span className="text-acc">.</span>
    </Link>
  );
}
