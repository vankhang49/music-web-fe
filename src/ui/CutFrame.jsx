import React, { forwardRef } from "react";
import { cn } from "./cn";
import { CoverImage } from "./primitives/Misc";

const INNER = { tl: "borderBottomRightRadius", tr: "borderBottomLeftRadius", bl: "borderTopRightRadius", br: "borderTopLeftRadius" };
const CENTER = { tl: "100% 100%", tr: "0% 100%", bl: "100% 0%", br: "0% 0%" };
// Góc có khối --bg thì bỏ bo của khung ở góc đó: khối đã che vùng này, còn bo + khối cùng màu làm lộ viền mảnh của ảnh khi khử răng cưa.
const OUTER = { tl: "borderTopLeftRadius", tr: "borderTopRightRadius", bl: "borderBottomLeftRadius", br: "borderBottomRightRadius" };
const KEYS = ["tl", "tr", "bl", "br"];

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
    style={{ ...Object.fromEntries(KEYS.filter((k) => corners[k]).map((k) => [OUTER[k], 0])), ...style }}
    {...rest}
  >
    <CoverImage src={largeArtwork(src)} alt={alt} imgPosition={imgPosition} className="absolute inset-0 h-full w-full" />
    {KEYS.filter((k) => corners[k]).map((k) => (
      <Corner key={k} pos={k} {...corners[k]} />
    ))}
    {children}
  </div>
));
CutFrame.displayName = "CutFrame";
