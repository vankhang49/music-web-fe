import React from "react";
import { cn } from "../cn";

/**
 * Ảnh bìa bên trái, cột chữ (tên bài, dòng phụ) canh giữa bên phải.
 * Có buttonProps thì ảnh và tên bài nằm trong một nút; dòng phụ luôn nằm ngoài nút để chứa được link.
 * Lưới con (subgrid) giữ dòng phụ trong cùng cột chữ với tên bài.
 */
export function CoverTitle({ cover, title, subtitle, buttonProps, className }) {
  const Tag = buttonProps ? "button" : "div";
  return (
    <div className={cn("grid min-w-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto_auto_1fr] gap-x-3", className)}>
      <Tag
        {...(buttonProps && { type: "button", ...buttonProps })}
        className={cn(
          "col-span-2 col-start-1 row-span-4 row-start-1 grid grid-cols-subgrid grid-rows-subgrid",
          buttonProps && "cursor-pointer border-0 bg-transparent p-0 text-left"
        )}
      >
        <span className="col-start-1 row-span-4 row-start-1 self-center">{cover}</span>
        <span className="col-start-2 row-start-2 min-w-0">{title}</span>
      </Tag>
      {/* justify-self-start: chỉ chiếm bề rộng chữ, phần trống còn lại của dòng vẫn bấm được nút. */}
      <div className="col-start-2 row-start-3 min-w-0 max-w-full justify-self-start">{subtitle}</div>
    </div>
  );
}
