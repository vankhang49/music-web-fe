import React from "react";
import {render, screen, within} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter} from "react-router-dom";
import HomePage from "../HomePage";
import * as albumService from "../../../core/services/AlbumService";
import * as songService from "../../../core/services/SongService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";

jest.mock("../../../core/services/AlbumService", () => ({getAllSuggestedAlbums: jest.fn(), getAllNewAlbumsRelease: jest.fn()}));
jest.mock("../../../core/services/SongService", () => ({
    getAllSuggestedSongs: jest.fn(), getTop3SongsIn7Days: jest.fn(), getNewSongsRelease: jest.fn(),
}));
jest.mock("../../../core/services/FavoriteService", () => ({addFavoriteAlbum: jest.fn()}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../components/Modal/ModalSongMenu", () => () => null);

const song = (id, title) => ({songId: id, title, artists: [{artistName: "Ca sĩ mẫu"}], duration: 100});
const album = (id, title) => ({albumId: id, title, songs: []});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    usePlayMusic.mockReturnValue({playSongList: [], songIndexList: 0});
    songService.getAllSuggestedSongs.mockResolvedValue([song(1, "Bài gợi ý")]);
    songService.getTop3SongsIn7Days.mockResolvedValue([]);
    songService.getNewSongsRelease.mockResolvedValue(Array.from({length: 11}, (_, i) => song(100 + i, `Bài mới ${i + 1}.`)));
    albumService.getAllSuggestedAlbums.mockResolvedValue([album(2, "Album gợi ý")]);
    albumService.getAllNewAlbumsRelease.mockResolvedValue(Array.from({length: 8}, (_, i) => album(200 + i, `Album mới ${i + 1}.`)));
});

const sectionOf = async (name) => (await screen.findByRole("heading", {name})).closest("section");
const renderPage = () => render(<MemoryRouter><HomePage/></MemoryRouter>);

test("Mới phát hành lấy 9 bài đầu, Nhạc hot gây bão lấy 6 album đầu", async () => {
    renderPage();
    const songs = await sectionOf("Mới phát hành");
    expect(songService.getNewSongsRelease).toHaveBeenCalledWith("");
    expect(within(songs).getAllByText(/^Bài mới \d+\.$/)).toHaveLength(9);
    expect(within(songs).queryByText("Bài gợi ý")).not.toBeInTheDocument();

    const albums = await sectionOf("Nhạc hot gây bão");
    expect(albumService.getAllNewAlbumsRelease).toHaveBeenCalledWith("");
    expect(within(albums).getAllByText(/^Album mới \d+\.$/)).toHaveLength(6);
    expect(within(albums).queryByText("Album gợi ý")).not.toBeInTheDocument();

    expect(within(await sectionOf("Gợi ý dành cho bạn")).getByText("Bài gợi ý")).toBeInTheDocument();
    expect(within(await sectionOf("Có thể bạn muốn nghe")).getByText("Album gợi ý")).toBeInTheDocument();
});

test("API mới phát hành trả 204 (data rỗng) hoặc lỗi thì ẩn khối đó, khối khác vẫn hiện", async () => {
    songService.getNewSongsRelease.mockResolvedValue("");
    albumService.getAllNewAlbumsRelease.mockRejectedValue(new Error("lỗi"));
    renderPage();
    await sectionOf("Gợi ý dành cho bạn");
    await sectionOf("Có thể bạn muốn nghe");
    expect(screen.queryByRole("heading", {name: "Mới phát hành"})).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", {name: "Nhạc hot gây bão"})).not.toBeInTheDocument();
});
