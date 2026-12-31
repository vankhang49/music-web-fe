import React, { forwardRef } from "react";
import { cn } from "./cn";
import { CoverImage } from "./primitives/Misc";

const INNER = { tl: "borderBottomRightRadius", tr: "borderBottomLeftRadius", bl: "borderTopRightRadius", br: "borderTopLeftRadius" };
const CENTER = { tl: "100% 100%", tr: "0% 100%", bl: "100% 0%", br: "0% 0%" };
const KEYS = ["tl", "tr", "bl", "br"];

/**
 * clip-path khoét ảnh ở dưới các khối góc (chừa 1px gối lên và phần bo trong của khối).
 * Khung bo cả góc có khối để không lộ góc nhọn khi trang có ảnh nền; nếu ảnh còn nằm dưới khối
 * thì khử răng cưa ở góc bo làm lộ viền mảnh của ảnh.
 */
export function coverClip(corners) {
  // Đi theo chiều kim đồng hồ; mỗi góc là các điểm [x, y] tính từ chính góc đó.
  const notch = (k) => {
    if (!corners[k]) return [[0, 0]];
    const { w, h, r = 30 } = corners[k];
    const fromVertical = [[0, h - 1], [w - r, h - 1], [w - r, h - r], [w - 1, h - r], [w - 1, 0]];
    return k === "tl" || k === "br" ? fromVertical : fromVertical.reverse();
  };
  const at = (v, far) => (far ? `calc(100% - ${v}px)` : `${v}px`);
  if (!KEYS.some((k) => corners[k])) return undefined;
  const points = ["tl", "tr", "br", "bl"].flatMap((k) => notch(k).map(([x, y]) => `${at(x, k[1] === "r")} ${at(y, k[0] === "b")}`));
  return `polygon(${points.join(", ")})`;
}

const Corner = ({ pos, w, h, r = 30, children }) => {
  const v = pos[0] === "t" ? "top" : "bottom";
  const hz = pos[1] === "l" ? "left" : "right";
  const bg = `radial-gradient(circle at ${CENTER[pos]}, transparent ${r - 0.5}px, var(--bg) ${r}px)`;
  const corner = { position: "absolute", zIndex: 2, width: r, height: r, "--cut-bg": bg, background: "var(--cut-bg)" };
  return (
    <>
      <div data-cut-block={pos} style={{ position: "absolute", zIndex: 2, background: "var(--bg)", [v]: 0, [hz]: 0, width: w, height: h, [INNER[pos]]: r }}>
        {children}
      </div>
      <div data-cut-corner={pos} style={{ ...corner, [v]: 0, [hz]: w }} />
      <div data-cut-corner={pos} style={{ ...corner, [v]: h, [hz]: 0 }} />
    </>
  );
};

// Ảnh bìa iTunes lưu bản 600px; khung rộng (~1700px) kéo giãn bản này nên bị vỡ. Xin bản lớn hơn từ cùng máy chủ.
const largeOne = (src) => (typeof src === "string" ? src.replace(/(mzstatic\.com\/image\/thumb\/.+\/)\d+x\d+bb\./, "$11600x1600bb.") : src);
const largeArtwork = (src) => (Array.isArray(src) ? src.map(largeOne) : largeOne(src));

export const CutFrame = forwardRef(({ src, alt = "", corners = {}, className, children, imgPosition, style, ...rest }, ref) => (
  <div
    ref={ref}
    className={cn("relative overflow-hidden rounded-frame", className)}
    style={style}
    {...rest}
  >
    <CoverImage src={largeArtwork(src)} alt={alt} imgPosition={imgPosition} className="absolute inset-0 h-full w-full" style={{ clipPath: coverClip(corners) }} />
    {KEYS.filter((k) => corners[k]).map((k) => (
      <Corner key={k} pos={k} {...corners[k]} />
    ))}
    {children}
  </div>
));
CutFrame.displayName = "CutFrame";
