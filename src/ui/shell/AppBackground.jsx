import React from "react";
import { useTheme } from "../theme/ThemeProvider";

/** Ảnh nền phủ kín cửa sổ, nằm dưới mọi thứ; lớp phủ màu nền giữ cho chữ dễ đọc
 * (cùng quy tắc [data-app-background] trong tokens.css cho chữ nằm thẳng trên ảnh). Không có url thì không render. */
export function AppBackground({ url }) {
  const { mode } = useTheme();
  if (!url) return null;
  return (
    <div data-app-background="" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <img src={url} alt="" className="h-full w-full object-cover" />
      <div data-bg-overlay="" className="absolute inset-0 bg-bg" style={{ opacity: mode === "dark" ? 0.45 : 0.4 }} />
    </div>
  );
}
