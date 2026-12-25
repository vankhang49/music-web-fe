import React, { forwardRef, useEffect, useState } from "react";
import { IoMusicalNotes } from "react-icons/io5";
import { initialsOf } from "../../utils/initials";
import { cn } from "../cn";

export const Show = ({ when, children, fallback = null }) => (when ? <>{children}</> : <>{fallback}</>);

export const Avatar = forwardRef(({ src, name, alt = "", size = 40, className, style, ...rest }, ref) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const box = { width: size, height: size, ...style };
  if (!src || failed) {
    return (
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
  return <img ref={ref} src={src} alt={alt} onError={() => setFailed(true)} className={cn("rounded-full object-cover", className)} style={box} {...rest} />;
});
Avatar.displayName = "Avatar";

export const CoverImage = forwardRef(({ src, alt = "", className, style, imgPosition, ...rest }, ref) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <div ref={ref} data-testid="cover-fallback" className={cn("flex items-center justify-center bg-soft text-muted", className)} style={style} {...rest}>
        <IoMusicalNotes size={24} aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
      style={{ ...(imgPosition ? { objectPosition: imgPosition } : null), ...style }}
      {...rest}
    />
  );
});
CoverImage.displayName = "CoverImage";
