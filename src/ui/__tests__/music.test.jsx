import React from "react";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SongRow, MediaCard, ProgressBar, Slider, ArtistLinks, formatDuration } from "../index";

const render = (ui) => rtlRender(ui, { wrapper: MemoryRouter });
const song = { songId: 1, title: "Bài hát thử", artists: [{ artistName: "A" }], coverImageUrl: "c.jpg", duration: 232, songListens: 50 };

test("formatDuration(232) === '3:52'; formatDuration(0) === '0:00'", () => {
  expect(formatDuration(232)).toBe("3:52");
  expect(formatDuration(0)).toBe("0:00");
});
test("SongRow tên dài 1 dòng: tiêu đề và nghệ sĩ có class truncate", () => {
  render(<SongRow song={song} onPlay={() => {}} />);
  expect(screen.getByText("Bài hát thử").className).toContain("truncate");
  expect(screen.getByRole("link", { name: "A" }).closest(".truncate")).toBeTruthy();
});
test("SongRow nhiều nghệ sĩ nối bằng ', '", () => {
  render(<SongRow song={{ ...song, artists: [{ artistName: "A" }, { artistName: "B" }] }} onPlay={() => {}} />);
  expect(screen.getByRole("link", { name: "B" }).closest(".truncate").textContent).toBe("A, B");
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
test("ArtistLinks: mỗi nghệ sĩ một link đã mã hóa tên", () => {
  const { container } = render(<ArtistLinks artists={[{ artistId: 1, artistName: "Mr. Siro" }, { artistId: 2, artistName: "Tyler, The Creator" }, { artistId: 3, artistName: "AC/DC" }]} />);
  expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/artists/Mr.%20Siro", "/artists/Tyler%2C%20The%20Creator", "/artists/AC%2FDC"]);
  expect(container.textContent).toBe("Mr. Siro, Tyler, The Creator, AC/DC");
});
test.each([[[]], [undefined]])("ArtistLinks danh sách %j → không render gì", (artists) => {
  const { container } = render(<ArtistLinks artists={artists} />);
  expect(container.innerHTML).toBe("");
});
test("ArtistLinks: bấm link không nổi bọt lên phần tử cha", () => {
  const onClick = jest.fn();
  render(<div onClick={onClick}><ArtistLinks artists={song.artists} /></div>);
  fireEvent.click(screen.getByRole("link", { name: "A" }));
  expect(onClick).not.toHaveBeenCalled();
});
test("SongRow: bấm tên ca sĩ không gọi onPlay, không có link nằm trong nút", () => {
  const onPlay = jest.fn();
  const { container } = render(<SongRow song={song} onPlay={onPlay} onMenu={() => {}} />);
  fireEvent.click(screen.getByRole("link", { name: "A" }));
  expect(onPlay).not.toHaveBeenCalled();
  expect(container.querySelector("button a")).toBeNull();
});
test("SongRow: bấm tên bài vẫn gọi onPlay", () => {
  const onPlay = jest.fn();
  render(<SongRow song={song} onPlay={onPlay} />);
  fireEvent.click(screen.getByText("Bài hát thử"));
  expect(onPlay).toHaveBeenCalledWith(song);
});
test("SongRow showYear hiện ' · 2024' sau tên ca sĩ", () => {
  render(<SongRow song={{ ...song, releaseDate: "2024-05-01" }} showYear onPlay={() => {}} />);
  expect(screen.getByRole("link", { name: "A" }).closest(".truncate").textContent).toBe("A · 2024");
});
test("SongRow không có nghệ sĩ: chỉ hiện năm, không có dấu ' · ' thừa", () => {
  render(<SongRow song={{ ...song, artists: [], releaseDate: "2024-05-01" }} showYear onPlay={() => {}} />);
  expect(screen.getByText("2024").textContent).toBe("2024");
});
