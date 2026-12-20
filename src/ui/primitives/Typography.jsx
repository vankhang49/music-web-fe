import React, { forwardRef } from "react";
import { cn } from "../cn";

const TEXT = { md: "text-base", sm: "text-sm", xs: "text-xs" };

export const Text = forwardRef(({ as: Tag = "p", size = "md", muted, className, ...rest }, ref) => (
  <Tag ref={ref} className={cn(TEXT[size], muted ? "text-muted" : "text-ink", className)} {...rest} />
));
Text.displayName = "Text";

const HEADING = { 1: "text-4xl", 2: "text-[22px]", 3: "text-lg", 4: "text-base", 5: "text-sm", 6: "text-xs" };

export const Heading = forwardRef(({ level = 2, as, className, ...rest }, ref) => {
  const Tag = as || `h${level}`;
  return <Tag ref={ref} className={cn("font-extrabold tracking-[-.02em] text-ink", HEADING[level], className)} {...rest} />;
});
Heading.displayName = "Heading";

const NUM = { sm: 22, md: 34, lg: 72, xl: 118 };

export const Num = forwardRef(({ as: Tag = "span", size = "md", className, style, ...rest }, ref) => (
  <Tag
    ref={ref}
    className={cn("font-black", className)}
    style={{ fontSize: NUM[size], fontWeight: 900, letterSpacing: "-.06em", lineHeight: 0.85, ...style }}
    {...rest}
  />
));
Num.displayName = "Num";
