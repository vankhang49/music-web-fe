import React, { forwardRef } from "react";
import { cn } from "../cn";

/** Ô chọn gốc của trình duyệt, bo viên thuốc giống Input. Nhận `<option>` làm con. */
export const Select = forwardRef(({ invalid, className, wrapperClassName, children, ...rest }, ref) => (
  <div
    className={cn(
      "relative flex h-12 w-full items-center rounded-[999px] bg-card text-ink transition-colors",
      invalid ? "border-2 border-[#E0574A]" : "border-2 border-transparent focus-within:border-[var(--acc)]",
      wrapperClassName
    )}
  >
    <select
      ref={ref}
      aria-invalid={invalid ? "true" : undefined}
      className={cn("h-full w-full min-w-0 cursor-pointer appearance-none border-0 bg-transparent py-0 pl-5 pr-10 font-[inherit] text-sm text-ink outline-none", className)}
      {...rest}
    >
      {children}
    </select>
    <svg className="pointer-events-none absolute right-4 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  </div>
));
Select.displayName = "Select";

/** Ô nhập nhiều dòng, bo 24px. */
export const Textarea = forwardRef(({ invalid, className, ...rest }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid ? "true" : undefined}
    className={cn(
      "min-h-[160px] w-full resize-y rounded-[24px] bg-card px-5 py-3 font-[inherit] text-sm text-ink outline-none placeholder:text-muted",
      invalid ? "border-2 border-[#E0574A]" : "border-2 border-transparent focus:border-[var(--acc)]",
      className
    )}
    {...rest}
  />
));
Textarea.displayName = "Textarea";
