import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ChartHero } from "../ChartParts";

jest.mock("../../../core/contexts/PlayMusicContext", () => ({ usePlayMusic: jest.fn() }));

const song = { songId: 1, title: "Bài đầu bảng", artists: [{ artistId: 1, artistName: "Mr. Siro" }], songListens: [{ total: 7 }] };

test("ChartHero: tên ca sĩ là link tới trang nghệ sĩ, lượt nghe vẫn đứng sau", () => {
  render(<ChartHero song={song} onPlay={() => {}} />, { wrapper: MemoryRouter });
  const link = screen.getByRole("link", { name: "Mr. Siro" });
  expect(link).toHaveAttribute("href", "/artists/Mr.%20Siro");
  expect(link.closest(".truncate").textContent).toBe("Mr. Siro · 7 lượt nghe");
});
