import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { CutFrame } from "../index";
import { coverClip } from "../CutFrame";

const corners = { tl: { w: 100, h: 50, children: "A" }, br: { w: 80, h: 40, r: 20, children: "B" } };

test("CutFrame tạo 1 khối + 2 góc lõm cho mỗi góc được khai báo", () => {
  const { container } = render(<CutFrame src="x.jpg" alt="a" corners={corners} />);
  expect(container.querySelectorAll("[data-cut-block]").length).toBe(2);
  expect(container.querySelectorAll("[data-cut-corner]").length).toBe(4);
});
test("CutFrame góc lõm dùng radial-gradient màu var(--bg) với bán kính r", () => {
  // jsdom bỏ qua background: radial-gradient(...), nên đọc qua biến CSS --cut-bg (cùng giá trị gradient)
  const { container } = render(<CutFrame src="x.jpg" alt="a" corners={{ br: corners.br }} />);
  const c = container.querySelector("[data-cut-corner]");
  expect(c.style.getPropertyValue("--cut-bg")).toContain("radial-gradient");
  expect(c.style.getPropertyValue("--cut-bg")).toContain("var(--bg)");
  expect(c.style.getPropertyValue("--cut-bg")).toContain("19.5px");
  expect(c.style.width).toBe("20px");
});
test("CutFrame ảnh lỗi vẫn giữ khung và các khối góc", () => {
  const { container } = render(<CutFrame src="x.jpg" alt="a" corners={corners} />);
  fireEvent.error(screen.getByAltText("a"));
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
  expect(container.querySelectorAll("[data-cut-block]").length).toBe(2);
});
test("CutFrame giữ bo ở góc có khối: có ảnh nền trang thì không lộ góc nhọn", () => {
  const { container } = render(<CutFrame src="x.jpg" alt="a" corners={corners} />);
  expect(container.firstChild).toHaveClass("rounded-frame");
  expect(container.firstChild.style.borderTopLeftRadius).toBe("");
  expect(container.firstChild.style.borderBottomRightRadius).toBe("");
});
test("coverClip khoét ảnh dưới khối (chừa phần bo trong), góc không có khối giữ nguyên", () => {
  expect(coverClip({})).toBeUndefined();
  expect(coverClip({ tl: { w: 100, h: 50, r: 20 } })).toBe(
    "polygon(0px 49px, 80px 49px, 80px 30px, 99px 30px, 99px 0px, calc(100% - 0px) 0px, calc(100% - 0px) calc(100% - 0px), 0px calc(100% - 0px))");
  // br đi từ cạnh phải xuống cạnh dưới; bl từ cạnh dưới lên cạnh trái.
  expect(coverClip({ br: { w: 80, h: 40, r: 20 } })).toContain("calc(100% - 0px) calc(100% - 39px), calc(100% - 60px) calc(100% - 39px)");
  expect(coverClip({ bl: { w: 80, h: 40, r: 20 } })).toMatch(/79px calc\(100% - 0px\), .*0px calc\(100% - 39px\)\)$/);
});

test("CutFrame lấy bản ảnh iTunes lớn để banner rộng không bị vỡ", () => {
  const url = "https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/600x600bb.jpg";
  const { container } = render(<CutFrame src={url} alt="a" />);
  expect(container.querySelector("img").getAttribute("src")).toBe("https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/1600x1600bb.jpg");
});

test("CutFrame giữ nguyên ảnh không phải của iTunes", () => {
  const { container } = render(<CutFrame src="https://i.ytimg.com/vi/x/hqdefault.jpg" alt="a" />);
  expect(container.querySelector("img").getAttribute("src")).toBe("https://i.ytimg.com/vi/x/hqdefault.jpg");
});
