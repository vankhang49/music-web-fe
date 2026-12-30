import React from "react";
import {act, fireEvent, render, screen, within} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter, useLocation} from "react-router-dom";
import {toast} from "react-toastify";
import ModalSearch from "../ModalSearch";
import * as searchService from "../../../core/services/SearchService";
import * as catalogService from "../../../core/services/CatalogService";
import * as songService from "../../../core/services/SongService";
import * as artistService from "../../../core/services/ArtistService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {useAuth} from "../../../core/contexts/AuthContext";
import {getContinuation} from "../../../core/player/catalogAutofill";

jest.mock("react-toastify", () => ({toast: {error: jest.fn(), info: jest.fn()}}));
jest.mock("../../../core/services/SearchService", () => ({getSearchList: jest.fn(), searchCatalog: jest.fn()}));
jest.mock("../../../core/services/CatalogService", () => ({addTrack: jest.fn()}));
jest.mock("../../../core/services/SongService", () => ({getSongById: jest.fn()}));
jest.mock("../../../core/services/ArtistService", () => ({getArtistByArtistName: jest.fn()}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));

const track = (n, extra) => ({
    itunesTrackId: n, title: `Bài kho ${n}`, artistName: `Ca sĩ ${n}`, albumTitle: `Đĩa ${n}`,
    albumType: "ALBUM", artworkUrl: "", releaseYear: 2020, durationSec: 200, genreName: "V-Pop", ...extra,
});
const SONG = {songId: 55, title: "Bài kho 1", source: "YOUTUBE", externalId: "AAAAAAAAAAA"};

let play;
let onClose;

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    jest.useFakeTimers();
    play = {playSongList: [], songIndexList: 0, addSongList: jest.fn(), changeSongIndex: jest.fn(), toggleIsPlayingSong: jest.fn(), setAlbumPlaylistId: jest.fn()};
    onClose = jest.fn();
    usePlayMusic.mockReturnValue(play);
    useAuth.mockReturnValue({status: "authenticated"});
    searchService.getSearchList.mockResolvedValue([]);
    searchService.searchCatalog.mockResolvedValue([track(1), track(2, {releaseYear: null})]);
    catalogService.addTrack.mockResolvedValue(SONG);
});
afterEach(() => jest.useRealTimers());

const Path = () => <p data-testid="path">{useLocation().pathname}</p>;
const flush = (ms = 0) => act(async () => {
    jest.advanceTimersByTime(ms);
});

async function search(term) {
    render(<MemoryRouter><ModalSearch isOpen onClose={onClose}/><Path/></MemoryRouter>);
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: term}});
    await flush(600);
}

const row = (n) => screen.getByRole("button", {name: new RegExp(`Bài kho ${n}`)});
const click = async (element) => {
    fireEvent.click(element);
    await flush();
};

test("từ khoá ngắn hơn 2 ký tự không tìm trong kho nhạc", async () => {
    await search("  a ");
    expect(searchService.searchCatalog).not.toHaveBeenCalled();
    expect(screen.queryByText("Thêm từ kho nhạc")).not.toBeInTheDocument();
});

test("đợi 600 ms rồi tìm và hiện mục kho nhạc", async () => {
    render(<MemoryRouter><ModalSearch isOpen onClose={onClose}/></MemoryRouter>);
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: " lạ lùng "}});
    await flush(599);
    expect(searchService.searchCatalog).not.toHaveBeenCalled();
    await flush(1);
    expect(searchService.searchCatalog).toHaveBeenCalledWith("lạ lùng");
    expect(screen.getByText("Thêm từ kho nhạc")).toBeInTheDocument();
    expect(screen.getByText("Đĩa 1 · 2020")).toBeInTheDocument();
    expect(screen.getByText("Ca sĩ 1")).toBeInTheDocument();
    expect(screen.getByText("Đĩa 2")).toBeInTheDocument();
});

test("đang tải thì hiện khung chờ, danh sách rỗng thì ẩn cả mục", async () => {
    let resolve;
    searchService.searchCatalog.mockReturnValue(new Promise((r) => { resolve = r; }));
    await search("lạ lùng");
    expect(screen.getByTestId("catalog-skeleton")).toBeInTheDocument();
    await act(async () => resolve([]));
    expect(screen.queryByTestId("catalog-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByText("Thêm từ kho nhạc")).not.toBeInTheDocument();
});

test("kết quả cũ về muộn không đè kết quả mới", async () => {
    let resolveOld;
    searchService.searchCatalog.mockReturnValueOnce(new Promise((r) => { resolveOld = r; }))
        .mockResolvedValueOnce([track(2)]);
    await search("lạ");
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: "lạ lùng"}});
    await flush(600);
    await act(async () => resolveOld([track(1)]));
    expect(row(2)).toBeInTheDocument();
    expect(screen.queryByText("Bài kho 1")).not.toBeInTheDocument();
});

test("khách: báo, sang /login, không thêm bài", async () => {
    useAuth.mockReturnValue({status: "guest"});
    await search("lạ lùng");
    await click(row(1));
    expect(toast.info).toHaveBeenCalledWith("Đăng nhập để nghe bài này");
    expect(catalogService.addTrack).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
});

test("đang kiểm tra đăng nhập: bỏ qua lần bấm, không sang /login", async () => {
    useAuth.mockReturnValue({status: "loading"});
    await search("lạ lùng");
    await click(row(1));
    expect(toast.info).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(catalogService.addTrack).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId("path")).toHaveTextContent(/^\/$/);
    expect(row(1)).toBeInTheDocument();
});

test("không kiểm tra được đăng nhập (error): vẫn thử thêm bài, không sang /login", async () => {
    useAuth.mockReturnValue({status: "error"});
    await search("lạ lùng");
    await click(row(1));
    expect(catalogService.addTrack).toHaveBeenCalledWith(1);
    expect(toast.info).not.toHaveBeenCalled();
    expect(screen.getByTestId("path")).toHaveTextContent(/^\/$/);
});

test("không kiểm tra được đăng nhập, máy chủ trả 401: báo đăng nhập, không sang /login", async () => {
    useAuth.mockReturnValue({status: "error"});
    catalogService.addTrack.mockRejectedValue({response: {status: 401}});
    await search("lạ lùng");
    await click(row(1));
    expect(toast.error).toHaveBeenCalledWith("Đăng nhập để nghe bài này");
    expect(screen.getByTestId("path")).toHaveTextContent(/^\/$/);
});

test("đã đăng nhập: thêm bài, khoá các dòng khi chờ, rồi phát và đóng modal", async () => {
    let resolve;
    catalogService.addTrack.mockReturnValue(new Promise((r) => { resolve = r; }));
    await search("lạ lùng");
    await click(row(1));
    expect(catalogService.addTrack).toHaveBeenCalledWith(1);
    expect(row(1)).toBeDisabled();
    expect(row(2)).toBeDisabled();
    expect(screen.getByRole("status", {name: "Đang thêm bài"})).toBeInTheDocument();
    await act(async () => resolve(SONG));
    expect(play.addSongList).toHaveBeenCalledWith([SONG]);
    // Ghi nhớ các bài kho nhạc còn lại để tự nối vào hàng đợi khi sắp hết.
    expect(getContinuation().queue).toBe(play.addSongList.mock.calls[0][0]);
    expect(getContinuation().tracks.map((t) => t.itunesTrackId)).toEqual([2]);
    expect(play.changeSongIndex).toHaveBeenCalledWith(0);
    expect(play.setAlbumPlaylistId).toHaveBeenCalledWith(null);
    expect(onClose).toHaveBeenCalledWith(false);
    expect(row(2)).toBeEnabled();
});

test.each([
    [401, "Đăng nhập để nghe bài này"],
    [404, "Chưa tìm được bản phát cho bài này"],
    [429, "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai"],
    [503, "Không phát được bài này, thử lại sau"],
    [undefined, "Không phát được bài này, thử lại sau"],
])("lỗi %s hiện đúng câu, không hiện chữ từ máy chủ", async (status, message) => {
    catalogService.addTrack.mockRejectedValue({response: status && {status, data: {message: "raw"}}});
    await search("lạ lùng");
    await click(row(1));
    expect(toast.error).toHaveBeenCalledWith(message);
    expect(play.addSongList).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(row(1)).toBeEnabled();
});

const DB_SONG = {searchId: 9, searchTitle: "Bài trong máy", type: "song", artists: []};

test("bấm bài có sẵn thì phát, không sang trang album", async () => {
    searchService.getSearchList.mockResolvedValue([DB_SONG]);
    songService.getSongById.mockResolvedValue(SONG);
    await search("bài");
    expect(screen.queryByRole("link", {name: /Bài trong máy/})).not.toBeInTheDocument();
    // Có cả chip từ khoá cùng tên: dòng kết quả là nút nằm trong <li>.
    await click(screen.getAllByRole("button", {name: /Bài trong máy/}).find((b) => b.closest("li")));
    expect(songService.getSongById).toHaveBeenCalledWith(9);
    expect(play.addSongList).toHaveBeenCalledWith([SONG]);
    expect(play.changeSongIndex).toHaveBeenCalledWith(0);
    expect(onClose).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("path")).toHaveTextContent(/^\/$/);
});

test("không lấy được bài có sẵn thì báo lỗi", async () => {
    searchService.getSearchList.mockResolvedValue([DB_SONG]);
    songService.getSongById.mockResolvedValue({});
    await search("bài");
    await click(screen.getAllByRole("button", {name: /Bài trong máy/}).find((b) => b.closest("li")));
    expect(toast.error).toHaveBeenCalledWith("Không phát được bài này, thử lại sau");
    expect(play.addSongList).not.toHaveBeenCalled();
});

const pending = (mock) => {
    let resolve;
    let reject;
    mock.mockReturnValue(new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    }));
    return {resolve, reject};
};
const dbRow = (title = /Bài trong máy/) => screen.getAllByRole("button", {name: title}).find((b) => b.closest("li"));
const modal = (isOpen) => <MemoryRouter><ModalSearch isOpen={isOpen} onClose={onClose}/></MemoryRouter>;

async function searchRerenderable(term) {
    const view = render(modal(true));
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: term}});
    await flush(600);
    return view;
}

test.each([
    ["kho nhạc", () => pending(catalogService.addTrack), () => row(1)],
    ["có sẵn", () => pending(songService.getSongById), () => dbRow()],
])("đóng modal khi đang lấy bài %s thì không phát, không đóng lại lần nữa", async (_, defer, target) => {
    searchService.getSearchList.mockResolvedValue([DB_SONG]);
    const request = defer();
    const view = await searchRerenderable("bài");
    await click(target());
    view.rerender(modal(false));
    view.rerender(modal(true));
    await act(async () => request.resolve(SONG));
    expect(play.addSongList).not.toHaveBeenCalled();
    expect(play.toggleIsPlayingSong).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    // Mở lại thì ô tìm trống; gõ lại, các dòng đã hết khoá.
    await flush(600);
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: "bài"}});
    await flush(600);
    expect(target()).toBeEnabled();
});

test("bài đang là bài hiện tại (tạm dừng) thì phát tiếp, không thay hàng đợi", async () => {
    play.playSongList = [{songId: 1}, SONG];
    play.songIndexList = 1;
    await search("lạ lùng");
    await click(row(1));
    expect(play.toggleIsPlayingSong).toHaveBeenCalledWith(true);
    expect(play.addSongList).not.toHaveBeenCalled();
    expect(play.changeSongIndex).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledWith(false);
});

test("bài có sẵn đang lấy: dòng đó có spinner, mọi dòng bị khoá", async () => {
    searchService.getSearchList.mockResolvedValue([DB_SONG, {...DB_SONG, searchId: 10, searchTitle: "Bài khác"}]);
    const request = pending(songService.getSongById);
    await search("bài");
    await click(dbRow());
    expect(dbRow()).toContainElement(screen.getByRole("status", {name: "Đang thêm bài"}));
    expect(dbRow()).toBeDisabled();
    expect(dbRow(/Bài khác/)).toBeDisabled();
    expect(row(1)).toBeDisabled();
    await act(async () => request.resolve(SONG));
    expect(screen.queryByRole("status", {name: "Đang thêm bài"})).not.toBeInTheDocument();
    expect(dbRow(/Bài khác/)).toBeEnabled();
});

test("đang thêm bài kho nhạc thì dòng bài có sẵn cũng bị khoá", async () => {
    searchService.getSearchList.mockResolvedValue([DB_SONG]);
    pending(catalogService.addTrack);
    await search("bài");
    await click(row(1));
    expect(dbRow()).toBeDisabled();
});

test("kết quả DB của từ khoá cũ về muộn không đè kết quả mới", async () => {
    let resolveOld;
    searchService.getSearchList.mockReturnValueOnce(new Promise((r) => { resolveOld = r; }))
        .mockResolvedValueOnce([DB_SONG]);
    await search("bà");
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: "bài"}});
    await flush(600);
    await act(async () => resolveOld([{...DB_SONG, searchTitle: "Kết quả cũ"}]));
    expect(dbRow()).toBeInTheDocument();
    expect(screen.queryByText("Kết quả cũ")).not.toBeInTheDocument();
});

const ARTIST = {searchId: 3, searchTitle: "Mr. Siro", type: "artist"};
// Bài 1..7; lượt nghe cố ý không theo thứ tự: 4 > 7 > 2 > 6 > 1 > 5 > 3.
const artistSongs = [20, 50, 5, 90, 10, 30, 70].map((total, i) => ({
    songId: 100 + i + 1, title: `Bài nghệ sĩ ${i + 1}`, coverImageUrl: "", artists: [{artistName: "Mr. Siro"}],
    // Chia làm hai ngày: phải cộng các total chứ không lấy phần tử đầu.
    songListens: [{dateCreate: "2026-12-01", total: 1}, {dateCreate: "2026-12-02", total}],
}));
const SECTION = "Bài hát của Mr. Siro";
const withArtist = (list = [ARTIST]) => {
    searchService.getSearchList.mockResolvedValue(list);
    artistService.getArtistByArtistName.mockResolvedValue({artistName: "Mr. Siro", songs: artistSongs});
};
const section = () => screen.getByRole("heading", {name: SECTION}).closest("section");
const type = async (term) => {
    fireEvent.change(screen.getByRole("searchbox", {name: "Tìm kiếm"}), {target: {value: term}});
    await flush(600);
};

test("tìm ra nghệ sĩ: hiện 5 bài nhiều lượt nghe nhất và link Xem tất cả, nằm giữa kết quả DB và kho nhạc", async () => {
    withArtist();
    await search("siro");
    expect(artistService.getArtistByArtistName).toHaveBeenCalledWith("Mr. Siro");
    expect(within(section()).getAllByRole("button").map((b) => b.textContent.match(/Bài nghệ sĩ \d/)[0]))
        .toEqual([4, 7, 2, 6, 1].map((n) => `Bài nghệ sĩ ${n}`));
    expect(within(section()).getByRole("link", {name: "Xem tất cả"})).toHaveAttribute("href", "/artists/Mr.%20Siro");
    const titles = within(screen.getByTestId("search-results")).getAllByRole("heading").map((h) => h.textContent);
    expect(titles).toEqual(["Từ khoá liên quan", SECTION, "Thêm từ kho nhạc"]);
});

test("bấm bài của nghệ sĩ: phát theo đường bài có sẵn, không điều hướng", async () => {
    withArtist();
    songService.getSongById.mockResolvedValue(SONG);
    await search("siro");
    await click(within(section()).getByRole("button", {name: /Bài nghệ sĩ 4/}));
    expect(songService.getSongById).toHaveBeenCalledWith(104);
    // Bài được bấm phát trước, các bài khác của nghệ sĩ đang hiện xếp tiếp trong hàng đợi.
    const queue = play.addSongList.mock.calls[0][0];
    expect(queue[0]).toBe(SONG);
    expect(queue.slice(1).map((s) => s.songId)).toEqual([104, 107, 102, 106, 101]);
    expect(onClose).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("path")).toHaveTextContent(/^\/$/);
});

test("bấm Xem tất cả thì đóng modal và sang trang nghệ sĩ", async () => {
    withArtist();
    await search("siro");
    await click(screen.getByRole("link", {name: "Xem tất cả"}));
    expect(onClose).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("path")).toHaveTextContent("/artists/Mr.%20Siro");
});

test("nhiều nghệ sĩ trong kết quả: chỉ lấy nghệ sĩ đầu tiên", async () => {
    withArtist([DB_SONG, ARTIST, {...ARTIST, searchId: 4, searchTitle: "Siro Khác"}]);
    await search("siro");
    expect(artistService.getArtistByArtistName.mock.calls).toEqual([["Mr. Siro"]]);
    expect(screen.getAllByRole("heading", {name: /^Bài hát của/})).toHaveLength(1);
});

test("kết quả không có nghệ sĩ: không có mục này, không gọi getArtistByArtistName", async () => {
    searchService.getSearchList.mockResolvedValue([DB_SONG]);
    await search("bài");
    expect(artistService.getArtistByArtistName).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", {name: /^Bài hát của/})).not.toBeInTheDocument();
});

test.each([
    ["lỗi (service trả {})", {}],
    ["không có bài", {artistName: "Mr. Siro", songs: []}],
])("lấy nghệ sĩ %s: không có mục này, không báo lỗi", async (_, result) => {
    withArtist();
    artistService.getArtistByArtistName.mockResolvedValue(result);
    await search("siro");
    expect(artistService.getArtistByArtistName).toHaveBeenCalled();
    expect(screen.queryByRole("heading", {name: SECTION})).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
});

test.each([
    ["kết quả mới đã về", () => Promise.resolve([DB_SONG])],
    ["kết quả mới chưa về", () => new Promise(() => {})],
])("bài của nghệ sĩ từ khoá cũ về muộn không hiện (%s)", async (_, next) => {
    searchService.getSearchList.mockResolvedValueOnce([ARTIST]).mockImplementationOnce(next);
    const request = pending(artistService.getArtistByArtistName);
    await search("siro");
    await type("bài");
    await act(async () => request.resolve({artistName: "Mr. Siro", songs: artistSongs}));
    expect(screen.queryByRole("heading", {name: SECTION})).not.toBeInTheDocument();
});

test("bài của nghệ sĩ về sau khi đóng modal thì bỏ", async () => {
    searchService.getSearchList.mockResolvedValue([ARTIST]);
    const request = pending(artistService.getArtistByArtistName);
    const view = await searchRerenderable("siro");
    view.rerender(modal(false));
    await act(async () => request.resolve({artistName: "Mr. Siro", songs: artistSongs}));
    view.rerender(modal(true));
    expect(screen.queryByText("Bài nghệ sĩ 4")).not.toBeInTheDocument();
});
