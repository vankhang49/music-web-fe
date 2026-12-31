import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button, IconButton, Show, Avatar, CoverImage, Glass, Num, Card } from "../index";

test("Button accent dùng bg-acc và text-on-acc", () => {
  render(<Button>Phát</Button>);
  const b = screen.getByRole("button", { name: "Phát" });
  expect(b.className).toMatch(/bg-acc/);
  expect(b.className).toMatch(/text-on-acc/);
});
test("Button as=a render thẻ khác", () => {
  render(<Button as="a" href="/x">Đi</Button>);
  expect(screen.getByRole("link", { name: "Đi" })).toBeTruthy();
});
test("IconButton bắt buộc label → có aria-label", () => {
  render(<IconButton label="Phát nhạc"><span /></IconButton>);
  expect(screen.getByRole("button", { name: "Phát nhạc" }).getAttribute("aria-label")).toBe("Phát nhạc");
});
test("Show when=false render fallback", () => {
  render(<Show when={false} fallback={<i>không</i>}><b>có</b></Show>);
  expect(screen.getByText("không")).toBeTruthy();
  expect(screen.queryByText("có")).toBeNull();
});
test("CoverImage src rỗng → cover-fallback", () => {
  render(<CoverImage src="" alt="a" />);
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
});
test("CoverImage onError → cover-fallback", () => {
  render(<CoverImage src="x.jpg" alt="a" />);
  fireEvent.error(screen.getByAltText("a"));
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
});
test("CoverImage nhận danh sách: ảnh lỗi thì thử ảnh kế tiếp, bỏ qua ảnh rỗng", () => {
  render(<CoverImage src={["a.jpg", "", null, "b.jpg"]} alt="a" />);
  expect(screen.getByAltText("a").getAttribute("src")).toBe("a.jpg");
  fireEvent.error(screen.getByAltText("a"));
  expect(screen.getByAltText("a").getAttribute("src")).toBe("b.jpg");
  fireEvent.error(screen.getByAltText("a"));
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
});
test("Glass luôn sáng", () => {
  render(<Glass data-testid="g" />);
  expect(screen.getByTestId("g").style.color).toBe("rgb(27, 26, 28)");
});
test("Num xl dùng cỡ 118px", () => {
  render(<Num size="xl" data-testid="n">1</Num>);
  expect(screen.getByTestId("n").style.fontSize).toBe("118px");
});
test("Card dùng bg-card rounded-card", () => {
  render(<Card data-testid="c" />);
  expect(screen.getByTestId("c").className).toMatch(/bg-card.*rounded-card|rounded-card.*bg-card/);
});
test("Avatar không có src → chữ cái đầu trên nền acc, aria-label là tên", () => {
  render(<Avatar name="Nguyễn Văn An" />);
  const a = screen.getByRole("img", { name: "Nguyễn Văn An" });
  expect(a.textContent).toBe("NA");
  expect(a.className).toMatch(/bg-acc/);
  expect(a.className).toMatch(/text-on-acc/);
});
test("Avatar ảnh lỗi → chữ cái đầu; đổi src thì thử tải lại", () => {
  const { rerender } = render(<Avatar src="x.jpg" alt="" name="admin" />);
  fireEvent.error(document.querySelector("img"));
  expect(screen.getByRole("img", { name: "admin" }).textContent).toBe("A");
  rerender(<Avatar src="y.jpg" alt="" name="admin" />);
  expect(document.querySelector("img").getAttribute("src")).toBe("y.jpg");
});
test("Avatar không có name → dấu ?, aria-label lấy từ alt", () => {
  render(<Avatar alt="Ảnh xem trước" />);
  expect(screen.getByRole("img", { name: "Ảnh xem trước" }).textContent).toBe("?");
});
test("Avatar có frameUrl → khung aria-hidden chồng lên; khung lỗi thì ẩn", () => {
  render(<Avatar src="x.jpg" alt="" name="An" frameUrl="https://x/frame.png" />);
  const frame = document.querySelector("img[data-avatar-frame]");
  expect(frame.getAttribute("src")).toBe("https://x/frame.png");
  expect(frame.getAttribute("aria-hidden")).toBe("true");
  expect(frame.className).toMatch(/absolute/);
  expect(frame.parentElement.className).toMatch(/relative/);
  expect(frame.parentElement.querySelector('img[src="x.jpg"]')).toBeTruthy();
  fireEvent.error(frame);
  expect(document.querySelector("img[data-avatar-frame]")).toBeNull();
});
test("Avatar chữ cái đầu cũng có khung; không có frameUrl thì không bọc thêm", () => {
  const { container, rerender } = render(<Avatar name="An" frameUrl="https://x/frame.png" />);
  expect(document.querySelector("img[data-avatar-frame]")).toBeTruthy();
  rerender(<Avatar name="An" />);
  expect(document.querySelector("img[data-avatar-frame]")).toBeNull();
  expect(container.firstChild.getAttribute("aria-label")).toBe("An");
});
