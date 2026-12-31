import React from "react";
import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Select, Textarea, DashboardShell, ThemeProvider, isDashboardItemActive } from "../index";

const items = [
  { id: "dashboard", label: "Dashboard", link: "/dashboard", exact: true, icon: <i /> },
  { id: "songs", label: "Bài hát", link: "/dashboard/songs", match: ["/dashboard/songs", "/dashboard/song-create"], icon: <i /> },
];

function Demo({ onSubmit }) {
  const { register, handleSubmit } = useForm();
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Select aria-label="album" {...register("album")}>
        <option value="">-- Chọn --</option>
        <option value="a">A</option>
      </Select>
      <Textarea aria-label="loi" {...register("note")} />
      <button type="submit">gui</button>
    </form>
  );
}

test("Select và Textarea nhận ref từ react-hook-form", async () => {
  const onSubmit = jest.fn();
  render(<Demo onSubmit={onSubmit} />);
  userEvent.selectOptions(screen.getByLabelText("album"), "a");
  userEvent.type(screen.getByLabelText("loi"), "xin chao");
  userEvent.click(screen.getByText("gui"));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0]).toEqual({ album: "a", note: "xin chao" });
});

test("isDashboardItemActive: exact không khớp trang con, match gom trang tạo mới", () => {
  expect(isDashboardItemActive(items[0], "/dashboard")).toBe(true);
  expect(isDashboardItemActive(items[0], "/dashboard/songs")).toBe(false);
  expect(isDashboardItemActive(items[1], "/dashboard/song-create")).toBe(true);
  expect(isDashboardItemActive(items[1], "/dashboard/albums")).toBe(false);
});

test("DashboardShell hiện rail, đánh dấu mục hiện tại và nội dung", () => {
  window.matchMedia = window.matchMedia || ((q) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={["/dashboard/song-create"]}>
        <DashboardShell items={items}><p>noi dung</p></DashboardShell>
      </MemoryRouter>
    </ThemeProvider>
  );
  expect(screen.getByText("noi dung")).toBeInTheDocument();
  const nav = screen.getByRole("navigation", { name: "Quản trị" });
  expect(nav.querySelector('[aria-current="page"]')).toHaveAttribute("aria-label", "Bài hát");
});
