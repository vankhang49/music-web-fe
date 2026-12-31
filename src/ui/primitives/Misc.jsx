import React, { forwardRef, useEffect, useState } from "react";
import { IoMusicalNotes } from "react-icons/io5";
import { initialsOf } from "../../utils/initials";
import { cn } from "../cn";

export const Show = ({ when, children, fallback = null }) => (when ? <>{children}</> : <>{fallback}</>);

/** Khung trang trí (PNG trong suốt) chồng khít lên ảnh đại diện; ảnh khung lỗi thì bỏ qua. */
const Framed = ({ frameUrl, size, children }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [frameUrl]);
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {children}
      {!failed && (
        <img
          data-avatar-frame=""
          aria-hidden="true"
          alt=""
          src={frameUrl}
          onError={() => setFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      )}
    </span>
  );
};

export const Avatar = forwardRef(({ src, name, alt = "", size = 40, className, style, frameUrl, ...rest }, ref) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const box = { width: size, height: size, ...style };
  const framed = (node) => (frameUrl ? <Framed frameUrl={frameUrl} size={size}>{node}</Framed> : node);
  if (!src || failed) {
    return framed(
      <span
        ref={ref}
        role="img"
        aria-label={name || alt}
        className={cn("inline-flex select-none items-center justify-center rounded-full bg-acc font-bold leading-none text-on-acc", className)}
        style={{ fontSize: Math.round(size * 0.38), ...box }}
        {...rest}
      >
        {initialsOf(name)}
      </span>
    );
  }
  return framed(<img ref={ref} src={src} alt={alt} onError={() => setFailed(true)} className={cn("rounded-full object-cover", className)} style={box} {...rest} />);
});
Avatar.displayName = "Avatar";

// src là một link hoặc danh sách link dự phòng: ảnh lỗi thì thử link kế tiếp, hết link mới hiện ô nốt nhạc.
export const CoverImage = forwardRef(({ src, alt = "", className, style, imgPosition, ...rest }, ref) => {
  const sources = (Array.isArray(src) ? src : [src]).filter(Boolean);
  const sourcesKey = sources.join("\n");
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [sourcesKey]);
  const current = sources[index];
  if (!current) {
    return (
      <div ref={ref} data-testid="cover-fallback" className={cn("flex items-center justify-center bg-soft text-muted", className)} style={style} {...rest}>
        <IoMusicalNotes size={24} aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      ref={ref}
      src={current}
      alt={alt}
      onError={() => setIndex((i) => i + 1)}
      className={cn("object-cover", className)}
      style={{ ...(imgPosition ? { objectPosition: imgPosition } : null), ...style }}
      {...rest}
    />
  );
});
CoverImage.displayName = "CoverImage";
