import React, { forwardRef, useEffect, useState } from "react";
import { IoMusicalNotes } from "react-icons/io5";
import { cn } from "../cn";

export const Show = ({ when, children, fallback = null }) => (when ? <>{children}</> : <>{fallback}</>);

export const Avatar = forwardRef(({ src, alt = "", size = 40, className, style, ...rest }, ref) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const box = { width: size, height: size, ...style };
  if (!src || failed) {
    return <span ref={ref} role="img" aria-label={alt} className={cn("inline-block rounded-full bg-soft", className)} style={box} {...rest} />;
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
