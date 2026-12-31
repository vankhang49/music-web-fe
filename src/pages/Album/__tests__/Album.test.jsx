import React from "react";
import {render, screen} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {Album} from "../Album";
import * as albumService from "../../../core/services/AlbumService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";

jest.mock("../../../core/services/AlbumService", () => ({getAlbumById: jest.fn()}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../components/Modal/ModalSongMenu", () => () => null);

const ALBUM = {albumId: 1, title: "30", artists: [{artistId: 1, artistName: "Adele"}], songs: []};

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => usePlayMusic.mockReturnValue({playSongList: [], songIndexList: 0}));

const headerOf = async (extra) => {
    albumService.getAlbumById.mockResolvedValue({...ALBUM, ...extra});
    render(
        <MemoryRouter initialEntries={["/albums/1"]}>
            <Routes><Route path="/albums/:id" element={<Album/>}/></Routes>
        </MemoryRouter>
    );
    await screen.findByRole("heading", {level: 1, name: "30"});
    return screen.getByTestId("album-meta");
};

test.each([
    [{albumType: "ALBUM", releaseDate: "2021-11-19"}, "Album · 2021 · Adele"],
    [{albumType: "EP", releaseDate: null}, "EP · Adele"],
    [{albumType: "SINGLE", releaseDate: "2024-01-05", artists: []}, "Single · 2024"],
    [{albumType: null, releaseDate: null}, "Adele"],
])("phần đầu trang %j hiện \"%s\"", async (extra, text) => {
    expect((await headerOf(extra)).textContent).toBe(text);
});

test("danh sách bài giữ đúng thứ tự BE trả về", async () => {
    const song = (id, title) => ({songId: id, title, artists: [{artistName: "Adele"}]});
    await headerOf({songs: [song(9, "Bài thứ nhất"), song(3, "Bài thứ hai")]});
    expect(screen.getAllByRole("button", {name: / - Adele$/}).map((b) => b.getAttribute("aria-label")))
        .toEqual(["Bài thứ nhất - Adele", "Bài thứ hai - Adele"]);
});
