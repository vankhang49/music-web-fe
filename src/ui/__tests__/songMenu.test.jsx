import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ModalSongMenu from "../../components/Modal/ModalSongMenu";

const song = { songId: 1, title: "Bài mẫu", artists: [{ artistId: 3, artistName: "Nghệ sĩ mẫu" }], coverImageUrl: "" };
const DEAD = ["Chặn", "Thêm vào thư viện", "Thêm vào danh sách phát", "Phát tiếp theo", "Phát nội dung tương tự", "Thêm vào Playlist", "Sao chép link", "Chia sẻ"];

const renderMenu = (props) =>
  render(
    <MemoryRouter>
      <ModalSongMenu isOpen song={song} onClose={jest.fn()} {...props} />
    </MemoryRouter>
  );

test("không còn mục không hoạt động", () => {
  renderMenu({ onOpenLyrics: jest.fn() });
  const dialog = screen.getByRole("dialog", { name: "Tùy chọn bài hát" });
  for (const label of DEAD) expect(within(dialog).queryByText(label)).toBeNull();
  // mọi điều khiển còn lại là liên kết có href hoặc nút
  within(dialog).getAllByRole("link").forEach((a) => expect(a).toHaveAttribute("href", `/artists/${encodeURIComponent("Nghệ sĩ mẫu")}`));
  expect(within(dialog).getAllByRole("button")).toHaveLength(1);
});

test("Lời bài hát đóng menu rồi mở tab lời", () => {
  const onClose = jest.fn();
  const onOpenLyrics = jest.fn();
  renderMenu({ onClose, onOpenLyrics });
  fireEvent.click(screen.getByRole("button", { name: "Lời bài hát" }));
  expect(onClose).toHaveBeenCalled();
  expect(onOpenLyrics).toHaveBeenCalled();
});

test("không truyền onOpenLyrics thì không có nút Lời bài hát", () => {
  renderMenu({});
  expect(screen.queryByRole("button", { name: "Lời bài hát" })).toBeNull();
});
