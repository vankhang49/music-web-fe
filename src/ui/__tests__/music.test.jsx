import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { SongRow, MediaCard, ProgressBar, Slider, formatDuration } from "../index";

const song = { songId: 1, title: "Bài hát thử", artists: [{ artistName: "A" }], coverImageUrl: "c.jpg", duration: 232, songListens: 50 };

test("formatDuration(232) === '3:52'; formatDuration(0) === '0:00'", () => {
  expect(formatDuration(232)).toBe("3:52");
  expect(formatDuration(0)).toBe("0:00");
});
test("SongRow tên dài 1 dòng: tiêu đề và nghệ sĩ có class truncate", () => {
  render(<SongRow song={song} onPlay={() => {}} />);
  expect(screen.getByText("Bài hát thử").className).toContain("truncate");
  expect(screen.getByText("A").className).toContain("truncate");
});
test("SongRow nhiều nghệ sĩ nối bằng ', '", () => {
  render(<SongRow song={{ ...song, artists: [{ artistName: "A" }, { artistName: "B" }] }} onPlay={() => {}} />);
  expect(screen.getByText("A, B")).toBeTruthy();
});
test("SongRow rank=1 hiện '01'", () => {
  render(<SongRow song={song} rank={1} onPlay={() => {}} />);
  expect(screen.getByText("01")).toBeTruthy();
});
test("SongRow showListens tính width = songListens/maxListens", () => {
  const { container } = render(<SongRow song={song} showListens maxListens={200} onPlay={() => {}} />);
  expect(container.querySelector("[data-listens-bar]").style.width).toBe("25%");
});
test("SongRow prop listens ưu tiên hơn song.songListens", () => {
  const { container } = render(<SongRow song={{ ...song, songListens: [{ total: 9 }] }} listens={50} showListens maxListens={200} onPlay={() => {}} />);
  expect(container.querySelector("[data-listens-bar]").style.width).toBe("25%");
});
test("SongRow bấm gọi onPlay", () => {
  const onPlay = jest.fn();
  render(<SongRow song={song} onPlay={onPlay} />);
  fireEvent.click(screen.getByRole("button", { name: /Bài hát thử/ }));
  expect(onPlay).toHaveBeenCalledWith(song);
});
test("MediaCard image null → cover-fallback", () => {
  render(<MediaCard image={null} title="Thẻ thử" subtitle="Phụ đề" />);
  expect(screen.getByTestId("cover-fallback")).toBeTruthy();
});
test("ProgressBar bấm vị trí 30% gọi onSeek(~0.3)", () => {
  const onSeek = jest.fn();
  render(<ProgressBar value={0} onSeek={onSeek} />);
  const bar = screen.getByRole("slider");
  bar.getBoundingClientRect = () => ({ left: 100, width: 200, top: 0, height: 4, right: 300, bottom: 4 });
  fireEvent.click(bar, { clientX: 160 });
  expect(onSeek.mock.calls[0][0]).toBeCloseTo(0.3, 2);
  expect(bar.getAttribute("aria-valuenow")).toBe("0");
});
test("ProgressBar phím ArrowRight tăng 5%", () => {
  const onSeek = jest.fn();
  render(<ProgressBar value={0.2} onSeek={onSeek} />);
  fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
  expect(onSeek.mock.calls[0][0]).toBeCloseTo(0.25, 5);
});
test("Slider gọi onChange với số", () => {
  const onChange = jest.fn();
  render(<Slider value={0.5} onChange={onChange} label="Âm lượng" />);
  fireEvent.change(screen.getByLabelText("Âm lượng"), { target: { value: "0.7" } });
  expect(onChange).toHaveBeenCalledWith(0.7);
});
