import React, { forwardRef } from "react";
import { cn } from "../cn";

const gapStyle = (gap, style) => (gap === undefined ? style : { gap: typeof gap === "number" ? `${gap}px` : gap, ...style });
const ALIGN = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline" };
const JUSTIFY = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between", around: "justify-around" };

export const Stack = forwardRef(({ gap, className, style, ...rest }, ref) => (
  <div ref={ref} className={cn("flex flex-col", className)} style={gapStyle(gap, style)} {...rest} />
));
Stack.displayName = "Stack";

export const Row = forwardRef(({ gap, align, justify, className, style, ...rest }, ref) => (
  <div ref={ref} className={cn("flex flex-row", ALIGN[align], JUSTIFY[justify], className)} style={gapStyle(gap, style)} {...rest} />
));
Row.displayName = "Row";

export const Grid = forwardRef(({ cols, gap, className, style, ...rest }, ref) => (
  <div
    ref={ref}
    className={cn("grid", className)}
    style={gapStyle(gap, { ...(cols ? { gridTemplateColumns: typeof cols === "number" ? `repeat(${cols}, minmax(0, 1fr))` : cols } : null), ...style })}
    {...rest}
  />
));
Grid.displayName = "Grid";

export const Container = forwardRef(({ className, ...rest }, ref) => (
  <div ref={ref} className={cn("mx-auto w-full max-w-screen-2xl px-4 md:px-8", className)} {...rest} />
));
Container.displayName = "Container";
