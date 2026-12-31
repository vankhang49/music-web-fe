import React from "react";
import {act, fireEvent, render, screen, within} from "@testing-library/react";
import "@testing-library/jest-dom";
import {Link, MemoryRouter, Route, Routes, useLocation} from "react-router-dom";
import {toast} from "react-toastify";
import {Artist} from "../Artist";
import * as artistService from "../../../core/services/ArtistService";
import * as searchService from "../../../core/services/SearchService";
import * as catalogService from "../../../core/services/CatalogService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {useAuth} from "../../../core/contexts/AuthContext";
import {getContinuation} from "../../../core/player/catalogAutofill";

jest.mock("react-toastify", () => ({toast: {error: jest.fn(), info: jest.fn()}}));
jest.mock("../../../core/services/ArtistService", () => ({getArtistByArtistName: jest.fn()}));
jest.mock("../../../core/services/SearchService", () => ({searchCatalogByArtist: jest.fn()}));
jest.mock("../../../core/services/CatalogService", () => ({addTrack: jest.fn()}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("../../../components/SongCard/SongCard", () => ({song}) => <div>{song.title}</div>);

const track = (n) => ({
    itunesTrackId: n, title: `Bài kho ${n}`, artistName: "Ca sĩ A", albumTitle: `Đĩa ${n}`,
    albumType: "ALBUM", artworkUrl: "", releaseYear: 2020, durationSec: 200, genreName: "V-Pop",
});
const SONG = {songId: 55, title: "Bài kho 1", source: "YOUTUBE", externalId: "AAAAAAAAAAA"};
const ARTIST = {
    artistId: 1, artistName: "Ca sĩ A", avatar: "avatar.jpg",
    songs: [{songId: 1, title: "Bài trong máy", coverImageUrl: "song.jpg"}],
    albums: [{albumId: 2, title: "Đĩa đầu", coverImageUrl: "album.jpg"}],
};

let play;

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    play = {playSongList: [], songIndexList: 0, addSongList: jest.fn(), changeSongIndex: jest.fn(), toggleIsPlayingSong: jest.fn(), setAlbumPlaylistId: jest.fn()};
    usePlayMusic.mockReturnValue(play);
    useAuth.mockReturnValue({status: "authenticated"});
    artistService.getArtistByArtistName.mockResolvedValue(ARTIST);
    searchService.searchCatalogByArtist.mockResolvedValue([track(1), track(2)]);
    catalogService.addTrack.mockResolvedValue(SONG);
});

const Path = () => <p data-testid="path">{useLocation().pathname}</p>;
const flush = () => act(async () => {});

async function open() {
    render(
        <MemoryRouter initialEntries={["/artists/Ca sĩ A"]}>
            <Link to="/artists/Ca sĩ B">sang B</Link>
            <Routes>
                <Route path="/artists/:artistName" element={<Artist/>}/>
                <Route path="/login" element={null}/>
            </Routes>
            <Path/>
        </MemoryRouter>
    );
    await flush();
}

const row = (n) => screen.getByRole("button", {name: new RegExp(`Bài kho ${n}`)});
const click = async (element) => {
    fireEvent.click(element);
    await flush();
};
const heroSrc = () => within(screen.getByTestId("artist-hero")).getByRole("img").getAttribute("src");
const headings = () => screen.getAllByRole("heading", {level: 2}).map((h) => h.textContent);

test("mục kho nhạc hiện ngay dưới bài hát nổi bật", async () => {
    await open();
    expect(searchService.searchCatalogByArtist).toHaveBeenCalledWith("Ca sĩ A");
    expect(headings()).toEqual(["Bài hát nổi bật", "Thêm từ kho nhạc", "Album"]);
    expect(row(1)).toBeInTheDocument();
    expect(screen.getByText("Đĩa 2 · 2020")).toBeInTheDocument();
});

test("danh sách rỗng thì không có tiêu đề mục", async () => {
    searchService.searchCatalogByArtist.mockResolvedValue([]);
    await open();
    expect(headings()).toEqual(["Bài hát nổi bật", "Album"]);
});

test("đang tải thì có skeleton; kết quả rỗng thì ẩn cả mục", async () => {
    let resolve;
    searchService.searchCatalogByArtist.mockReturnValue(new Promise((r) => { resolve = r; }));
    await open();
    expect(headings()).toEqual(["Bài hát nổi bật", "Thêm từ kho nhạc", "Album"]);
    expect(screen.getByTestId("catalog-skeleton")).toBeInTheDocument();
    await act(async () => resolve([]));
    expect(headings()).toEqual(["Bài hát nổi bật", "Album"]);
    expect(screen.queryByTestId("catalog-skeleton")).not.toBeInTheDocument();
});

test("khách: báo, sang /login, không thêm bài", async () => {
    useAuth.mockReturnValue({status: "guest"});
    await open();
    await click(row(1));
    expect(toast.info).toHaveBeenCalledWith("Đăng nhập để nghe bài này");
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
    expect(catalogService.addTrack).not.toHaveBeenCalled();
});

test("đang kiểm tra đăng nhập: bỏ qua lần bấm", async () => {
    useAuth.mockReturnValue({status: "loading"});
    await open();
    await click(row(1));
    expect(catalogService.addTrack).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
});

test("đã đăng nhập: thêm, phát, bỏ dòng và tải lại nghệ sĩ", async () => {
    let resolve;
    catalogService.addTrack.mockReturnValue(new Promise((r) => { resolve = r; }));
    await open();
    artistService.getArtistByArtistName.mockResolvedValue({...ARTIST, songs: [...ARTIST.songs, {songId: 55, title: "Bài vừa thêm"}]});
    await click(row(1));
    expect(catalogService.addTrack).toHaveBeenCalledWith(1);
    expect(row(1)).toBeDisabled();
    expect(row(2)).toBeDisabled();
    expect(row(1)).toContainElement(screen.getByRole("status", {name: "Đang thêm bài"}));
    await act(async () => resolve(SONG));
    // Bài vừa thêm phát trước, các bài của nghệ sĩ đã có trong kho xếp tiếp trong hàng đợi.
    expect(play.addSongList).toHaveBeenCalledWith([SONG, ARTIST.songs[0]]);
    // Ghi nhớ các bài kho nhạc còn lại để tự nối vào hàng đợi khi sắp hết.
    expect(getContinuation().queue).toBe(play.addSongList.mock.calls[0][0]);
    expect(getContinuation().tracks.map((t) => t.itunesTrackId)).toEqual([2]);
    expect(play.changeSongIndex).toHaveBeenCalledWith(0);
    expect(play.setAlbumPlaylistId).toHaveBeenCalledWith(null);
    expect(screen.queryByRole("button", {name: /Bài kho 1/})).not.toBeInTheDocument();
    expect(row(2)).toBeEnabled();
    expect(artistService.getArtistByArtistName).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Bài vừa thêm")).toBeInTheDocument();
});

test("tải lại nghệ sĩ bị lỗi thì giữ dữ liệu cũ", async () => {
    await open();
    artistService.getArtistByArtistName.mockResolvedValue({});
    await click(row(1));
    expect(screen.getByRole("heading", {level: 1})).toHaveTextContent("Ca sĩ A");
    expect(screen.getByText("Bài trong máy")).toBeInTheDocument();
});

test.each([
    [429, "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai"],
    [404, "Chưa tìm được bản phát cho bài này"],
])("lỗi %s hiện đúng câu, giữ dòng", async (status, message) => {
    catalogService.addTrack.mockRejectedValue({response: {status, data: {message: "raw"}}});
    await open();
    await click(row(1));
    expect(toast.error).toHaveBeenCalledWith(message);
    expect(play.addSongList).not.toHaveBeenCalled();
    expect(row(1)).toBeEnabled();
});

test("kết quả kho của nghệ sĩ cũ về muộn không đè nghệ sĩ mới", async () => {
    let resolveOld;
    searchService.searchCatalogByArtist.mockReturnValueOnce(new Promise((r) => { resolveOld = r; }))
        .mockResolvedValueOnce([track(2)]);
    await open();
    await click(screen.getByRole("link", {name: "sang B"}));
    await act(async () => resolveOld([track(1)]));
    expect(searchService.searchCatalogByArtist).toHaveBeenLastCalledWith("Ca sĩ B");
    expect(row(2)).toBeInTheDocument();
    expect(screen.queryByText("Bài kho 1")).not.toBeInTheDocument();
});

test("đổi nghệ sĩ thì không còn dòng kho của nghệ sĩ cũ", async () => {
    searchService.searchCatalogByArtist.mockResolvedValueOnce([track(1)])
        .mockReturnValueOnce(new Promise(() => {}));
    await open();
    await click(screen.getByRole("link", {name: "sang B"}));
    expect(screen.queryByText("Bài kho 1")).not.toBeInTheDocument();
    expect(screen.getByTestId("catalog-skeleton")).toBeInTheDocument();
});

test("đổi nghệ sĩ khi đang thêm bài thì không phát, không tải lại nghệ sĩ cũ", async () => {
    let resolve;
    catalogService.addTrack.mockReturnValue(new Promise((r) => { resolve = r; }));
    await open();
    await click(row(1));
    await click(screen.getByRole("link", {name: "sang B"}));
    await act(async () => resolve(SONG));
    expect(play.addSongList).not.toHaveBeenCalled();
    expect(artistService.getArtistByArtistName).toHaveBeenCalledTimes(2);
    expect(row(2)).toBeEnabled();
});

test("thêm bài lỗi sau khi đã đổi nghệ sĩ thì không báo lỗi", async () => {
    let reject;
    catalogService.addTrack.mockReturnValue(new Promise((_, r) => { reject = r; }));
    await open();
    await click(row(1));
    await click(screen.getByRole("link", {name: "sang B"}));
    await act(async () => reject({response: {status: 404}}));
    expect(toast.error).not.toHaveBeenCalled();
});

test("đang thêm ở A rồi sang B: dòng của B bấm được ngay, lời gọi cũ xong không mở khoá của B", async () => {
    let resolveA;
    catalogService.addTrack.mockReturnValueOnce(new Promise((r) => { resolveA = r; }))
        .mockReturnValueOnce(new Promise(() => {}));
    await open();
    await click(row(1));
    await click(screen.getByRole("link", {name: "sang B"}));
    expect(row(2)).toBeEnabled();
    await click(row(2));
    expect(catalogService.addTrack).toHaveBeenLastCalledWith(2);
    expect(catalogService.addTrack).toHaveBeenCalledTimes(2);
    await act(async () => resolveA(SONG));
    expect(row(1)).toBeDisabled();
    expect(row(2)).toBeDisabled();
});

test.each([
    ["có avatar", {}, "avatar.jpg"],
    ["avatar rỗng: ảnh album đầu", {avatar: ""}, "album.jpg"],
    ["không album: ảnh bài đầu", {avatar: null, albums: []}, "song.jpg"],
])("banner %s", async (_, extra, src) => {
    artistService.getArtistByArtistName.mockResolvedValue({...ARTIST, ...extra});
    await open();
    expect(heroSrc()).toBe(src);
});

test("banner: ảnh nghệ sĩ hỏng thì chuyển sang ảnh album đầu", async () => {
    artistService.getArtistByArtistName.mockResolvedValue({...ARTIST});
    await open();
    expect(heroSrc()).toBe("avatar.jpg");
    fireEvent.error(within(screen.getByTestId("artist-hero")).getByRole("img"));
    expect(heroSrc()).toBe("album.jpg");
});
