import React from "react";
import { render, screen } from "@testing-library/react";
import { PlaylistCover } from "../index";

const songs = (n) => Array.from({ length: n }, (_, i) => ({ songId: i + 1, coverImageUrl: `s${i + 1}.jpg` }));
const srcs = (container) => Array.from(container.querySelectorAll("img"), (i) => i.getAttribute("src"));

test("có coverImageUrl → đúng 1 ảnh của playlist", () => {
  const { container } = render(<PlaylistCover playlist={{ coverImageUrl: "p.jpg", songs: songs(5) }} />);
  expect(srcs(container)).toEqual(["p.jpg"]);
});
test("≥4 bài → lưới ảnh bìa 4 bài đầu", () => {
  const { container } = render(<PlaylistCover playlist={{ songs: songs(6) }} className="h-20 w-20" />);
  expect(srcs(container)).toEqual(["s1.jpg", "s2.jpg", "s3.jpg", "s4.jpg"]);
  expect(container.firstChild.className).toMatch(/grid-cols-2/);
  expect(container.firstChild.className).toMatch(/h-20 w-20/);
});
test.each([1, 3])("%i bài → ảnh bài đầu", (n) => {
  const { container } = render(<PlaylistCover playlist={{ songs: songs(n) }} />);
  expect(srcs(container)).toEqual(["s1.jpg"]);
});
test("0 bài → ô thay thế của CoverImage", () => {
  const { container } = render(<PlaylistCover playlist={{ songs: [] }} />);
  expect(srcs(container)).toEqual([]);
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
});
