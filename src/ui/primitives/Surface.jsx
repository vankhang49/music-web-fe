import React, { forwardRef } from "react";
import { cn } from "../cn";

const PILL = {
  outline: "border border-solid border-line text-ink",
  solid: "bg-ink text-card",
  accent: "bg-acc text-on-acc",
  soft: "bg-soft text-ink",
};

export const Pill = forwardRef(({ variant = "outline", size = "md", as: Tag = "span", className, ...rest }, ref) => (
  <Tag ref={ref} className={cn("inline-flex items-center gap-1 rounded-full font-semibold", PILL[variant], size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm", className)} {...rest} />
));
Pill.displayName = "Pill";

export const Card = forwardRef(({ as: Tag = "div", padded = true, className, ...rest }, ref) => (
  <Tag ref={ref} className={cn("bg-card rounded-card text-ink", padded && "p-5", className)} {...rest} />
));
Card.displayName = "Card";

export const Glass = forwardRef(({ as: Tag = "div", className, style, ...rest }, ref) => (
  <Tag
    ref={ref}
    className={cn("backdrop-blur-xl", className)}
    style={{ background: "rgba(255,255,255,.6)", color: "#1B1A1C", ...style }}
    {...rest}
  />
));
Glass.displayName = "Glass";
