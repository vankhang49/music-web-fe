import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter, useLocation} from "react-router-dom";
import {toast} from "react-toastify";
import ModalSearch from "../ModalSearch";
import * as searchService from "../../../core/services/SearchService";
import * as catalogService from "../../../core/services/CatalogService";
import * as songService from "../../../core/services/SongService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {useAuth} from "../../../core/contexts/AuthContext";

jest.mock("react-toastify", () => ({toast: {error: jest.fn(), info: jest.fn()}}));
jest.mock("../../../core/services/SearchService", () => ({getSearchList: jest.fn(), searchCatalog: jest.fn()}));
jest.mock("../../../core/services/CatalogService", () => ({addTrack: jest.fn()}));
jest.mock("../../../core/services/SongService", () => ({getSongById: jest.fn()}));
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
