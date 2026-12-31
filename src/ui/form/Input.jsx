import React, { forwardRef } from "react";
import { cn } from "../cn";

const RING = "border-2 border-transparent focus-within:border-[var(--acc)]";
const RING_INVALID = "border-2 border-[#E0574A]";

export const Input = forwardRef(({ icon, invalid, className, wrapperClassName, ...inputProps }, ref) => (
  <div
    className={cn(
      "flex h-12 w-full items-center gap-3 rounded-[999px] bg-card px-5 text-ink transition-colors",
      invalid ? RING_INVALID : RING,
      wrapperClassName
    )}
  >
    {icon ? <span className="flex shrink-0 text-muted">{icon}</span> : null}
    <input
      ref={ref}
      aria-invalid={invalid ? "true" : undefined}
      className={cn("h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-[inherit] text-sm text-ink outline-none placeholder:text-muted", className)}
      {...inputProps}
    />
  </div>
));
Input.displayName = "Input";

const SearchIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

// Kéo ảnh bìa hoặc link vào ô thì trình duyệt mặc định dán địa chỉ của nó; chỉ nhận chữ được kéo vào.
const ignoreLinkDrop = (e) => {
  const types = Array.from(e.dataTransfer?.types || []);
  if (types.includes("text/uri-list") || types.includes("Files")) e.preventDefault();
};

export const SearchInput = forwardRef(({ placeholder = "Bài hát, nghệ sĩ, album…", ...rest }, ref) => (
  <Input ref={ref} type="search" icon={SearchIcon} placeholder={placeholder} onDrop={ignoreLinkDrop} {...rest} />
));
SearchInput.displayName = "SearchInput";
