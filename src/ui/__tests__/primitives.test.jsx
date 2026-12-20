import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button, IconButton, Show, CoverImage, Glass, Num, Card } from "../index";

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
