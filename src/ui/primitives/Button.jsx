import React, { forwardRef } from "react";
import { cn } from "../cn";

const VARIANT = {
  accent: "bg-acc text-on-acc",
  solid: "bg-ink text-card",
  outline: "border border-solid border-line text-ink bg-transparent",
  soft: "bg-soft text-ink",
};
const SIZE = { sm: "h-9 px-4 text-sm", md: "h-11 px-6 text-sm", lg: "h-14 px-8 text-base" };

export const Button = forwardRef(({ variant = "accent", size = "md", icon, as: Tag = "button", className, children, ...rest }, ref) => (
  <Tag
    ref={ref}
    {...(Tag === "button" ? { type: "button" } : {})}
    className={cn("inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-0 font-bold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50", VARIANT[variant], SIZE[size], className)}
    {...rest}
  >
    {icon}
    {children}
  </Tag>
));
Button.displayName = "Button";

export const IconButton = forwardRef(({ variant = "soft", size = 44, label, as: Tag = "button", className, style, children, ...rest }, ref) => (
  <Tag
    ref={ref}
    {...(Tag === "button" ? { type: "button" } : {})}
    aria-label={label}
    className={cn("inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border-0 p-0 transition-opacity hover:opacity-90", variant === "accent" ? "bg-acc text-on-acc" : "bg-soft text-ink", className)}
    style={{ width: size, height: size, ...style }}
    {...rest}
  >
    {children}
  </Tag>
));
IconButton.displayName = "IconButton";
