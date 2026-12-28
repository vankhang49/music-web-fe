import React from "react";
import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import NewRelease from "../NewRelease";
import * as songService from "../../../core/services/SongService";
import * as albumService from "../../../core/services/AlbumService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";

jest.mock("../../../core/services/AlbumService", () => ({getAllNewAlbumsRelease: jest.fn()}));
jest.mock("../../../core/services/SongService", () => ({getNewSongsRelease: jest.fn()}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../components/Modal/ModalSongMenu", () => () => null);

const song = (id, title, releaseDate) => ({songId: id, title, releaseDate, artists: [{artistName: "Adele"}], duration: 100});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    usePlayMusic.mockReturnValue({playSongList: [], songIndexList: 0});
    songService.getNewSongsRelease.mockResolvedValue([song(1, "Bài có ngày", "2021-11-19"), song(2, "Bài không ngày", null)]);
});

const renderPage = (path = "/new-release/songs") => render(
    <MemoryRouter initialEntries={[path]}>
        <Routes><Route path="/new-release/:option" element={<NewRelease/>}/></Routes>
    </MemoryRouter>
);

test("thẻ bài hiện năm phát hành cạnh ca sĩ; không có ngày thì không hiện", async () => {
    renderPage();
    await screen.findAllByRole("link", {name: "Adele"});
    const subtitles = screen.getAllByRole("link", {name: "Adele"}).map((a) => a.closest(".truncate").textContent);
    expect(subtitles).toEqual(["Adele · 2021", "Adele"]);
});

test("tab Nhật Bản đứng sau Hàn Quốc và gọi API với \"Nhật Bản\"", async () => {
    renderPage();
    const names = screen.getAllByRole("button").filter((b) => b.hasAttribute("aria-pressed")).map((b) => b.textContent);
    expect(names).toEqual(["Tất cả", "Việt Nam", "Âu Mỹ", "Hàn Quốc", "Nhật Bản"]);
    await userEvent.click(screen.getByRole("button", {name: "Nhật Bản"}));
    await waitFor(() => expect(songService.getNewSongsRelease).toHaveBeenLastCalledWith("Nhật Bản"));
});

test("thẻ album hiện ca sĩ và năm phát hành, không hiện thời điểm thêm vào hệ thống", async () => {
    const dateCreate = new Date().toISOString();
    albumService.getAllNewAlbumsRelease.mockResolvedValue([
        {albumId: 1, title: "30", releaseDate: "2021-11-19", dateCreate, artists: [{artistName: "Adele"}]},
        {albumId: 2, title: "Không ngày", dateCreate, artists: [{artistName: "Binz"}]},
    ]);
    renderPage("/new-release/albums");
    expect(await screen.findByText("Adele · 2021")).toBeInTheDocument();
    expect(screen.getByText("Binz")).toBeInTheDocument();
    expect(screen.queryByText(/Hôm nay/)).not.toBeInTheDocument();
});
