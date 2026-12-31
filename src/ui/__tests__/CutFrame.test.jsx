import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { CutFrame } from "../index";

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
test("CutFrame bỏ bo của khung ở góc có khối (tránh viền mảnh của ảnh), giữ bo ở góc khác", () => {
  const { container } = render(<CutFrame src="x.jpg" alt="a" corners={{ br: corners.br }} />);
  const frame = container.firstChild;
  expect(frame.style.borderBottomRightRadius).toBe("0");
  expect(frame.style.borderTopLeftRadius).toBe("");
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
