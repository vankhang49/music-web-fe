import React from "react";
import { Link } from "react-router-dom";
import { IoPlay } from "react-icons/io5";
import { cn } from "../cn";
import { CoverImage } from "../primitives/Misc";
import { IconButton } from "../primitives/Button";

export function MediaCard({ image, cover, title, subtitle, to, onPlay, badge, action, className }) {
  const body = (
    <>
      <div className="relative aspect-square w-full overflow-hidden rounded-[18px]">
        {cover || <CoverImage src={image} alt="" className="h-full w-full" />}
        {badge && <span className="absolute left-2 top-2 rounded-full bg-acc px-2 py-0.5 text-xs font-bold text-on-acc">{badge}</span>}
      </div>
      <div className="mt-3 min-w-0">
        <div className="truncate font-bold text-ink">{title}</div>
        {subtitle && <div className="truncate text-sm text-muted">{subtitle}</div>}
      </div>
    </>
  );
  return (
    <div className={cn("relative rounded-[26px] bg-card p-3", className)}>
      {to ? <Link to={to} className="block no-underline">{body}</Link> : body}
      {action && <div className="absolute left-5 top-5">{action}</div>}
      {onPlay && (
        <IconButton label="Phát" variant="accent" size={40} onClick={onPlay} className="absolute right-5 top-[calc(100%-5.5rem)]">
          <IoPlay aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}
