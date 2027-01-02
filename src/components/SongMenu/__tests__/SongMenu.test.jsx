import React from "react";
import "@testing-library/jest-dom";
import {act, fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {toast} from "react-toastify";
import copy from "clipboard-copy";
import SongCard from "../../SongCard/SongCard";
import {SongMenuProvider} from "../SongMenuProvider";
import {placeMenu} from "../menuPosition";
import {Modal} from "../../../ui";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {useAuth} from "../../../core/contexts/AuthContext";
import * as favoriteService from "../../../core/services/FavoriteService";
import * as songService from "../../../core/services/SongService";
import {favorites} from "../../../core/favorites/favorites";

jest.mock("clipboard-copy", () => jest.fn());
jest.mock("react-toastify", () => ({toast: {error: jest.fn(), info: jest.fn(), success: jest.fn()}}));
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("../../../core/services/SongService", () => ({getSongById: jest.fn()}));
jest.mock("../../../core/services/FavoriteService", () => ({
    getFavoriteSongIds: jest.fn(), addFavoriteSong: jest.fn(), removeFavoriteSong: jest.fn(),
}));

const A = {songId: 1, title: "Bài A", artists: [{artistId: 3, artistName: "Nghệ sĩ A"}], source: "YOUTUBE", externalId: "abc_123", album: {albumId: 8, title: "Album"}};
const B = {songId: 2, title: "Bài B", artists: [{artistId: 4, artistName: "Nghệ sĩ B"}], source: "JAMENDO", externalId: "9"};

let play;
beforeEach(() => {
    favorites.song.reset();
    play = {playSongList: [], songIndexList: 0, insertNext: jest.fn(() => "inserted"), appendSong: jest.fn(() => true), addSongList: jest.fn(), changeSongIndex: jest.fn(), isPlayingFrom: () => false};
    usePlayMusic.mockReturnValue(play);
    useAuth.mockReturnValue({status: "authenticated", user: {userId: 5}});
    favoriteService.getFavoriteSongIds.mockResolvedValue([2]);
    favoriteService.addFavoriteSong.mockResolvedValue();
    favoriteService.removeFavoriteSong.mockResolvedValue();
    copy.mockResolvedValue();
});

const onOpenNowPlaying = jest.fn();
const renderCards = (songs = [A, B]) => render(
    <MemoryRouter>
        <SongMenuProvider onOpenNowPlaying={onOpenNowPlaying}>
            {songs.map((s, i) => <SongCard key={s.songId} songList={songs} song={s} index={i}/>)}
        </SongMenuProvider>
    </MemoryRouter>
);
const rightClick = async (title) => {
    let notPrevented;
    await act(async () => {
        notPrevented = fireEvent.contextMenu(screen.getByText(title), {clientX: 50, clientY: 60});
    });
    return notPrevented;
};
const choose = (name) => act(async () => {
    fireEvent.click(screen.getByRole("menuitem", {name}));
});

test("chuột phải vào bài mở menu của bài đó, không mở menu trình duyệt và không phát nhạc", async () => {
    renderCards();
    expect(await rightClick("Bài A")).toBe(false);
    const menu = screen.getByRole("menu", {name: "Tùy chọn bài hát Bài A"});
    expect(menu).toHaveStyle({left: "50px", top: "60px"});
    expect(within(menu).getAllByRole("menuitem").map((el) => el.textContent)).toEqual(
        ["Phát tiếp theo", "Thêm vào hàng chờ", "Thêm vào playlist", "Thêm vào yêu thích", "Xem album", "Sao chép link YouTube"]);
    expect(play.changeSongIndex).not.toHaveBeenCalled();
});

test("nút ... mở cùng menu", async () => {
    renderCards([B]);
    await act(async () => {
        fireEvent.click(screen.getByRole("button", {name: "Tùy chọn"}));
    });
    // Bài không có album, không phải YouTube: không hiện mục không làm được gì.
    expect(screen.getAllByRole("menuitem").map((el) => el.textContent)).toEqual(
        ["Phát tiếp theo", "Thêm vào hàng chờ", "Thêm vào playlist", "Bỏ khỏi yêu thích"]);
});

test("Phát tiếp theo và Thêm vào hàng chờ", async () => {
    renderCards();
    await rightClick("Bài A");
    await choose("Phát tiếp theo");
    expect(play.insertNext).toHaveBeenCalledWith(A);
    expect(screen.queryByRole("menu")).toBeNull();
    play.appendSong.mockReturnValue(false);
    await rightClick("Bài B");
    await choose("Thêm vào hàng chờ");
    expect(play.appendSong).toHaveBeenCalledWith(B);
    expect(toast.info.mock.calls.pop()[0].props).toEqual({song: B, message: "Bài này đã có trong hàng chờ"});
});

test("chỉ bài đang phát mới có Lời bài hát và Bình luận", async () => {
    usePlayMusic.mockReturnValue({...play, playSongList: [A]});
    renderCards();
    await rightClick("Bài A");
    await choose("Bình luận");
    expect(onOpenNowPlaying).toHaveBeenCalledWith("comments");
    await rightClick("Bài B");
    expect(screen.queryByRole("menuitem", {name: "Lời bài hát"})).toBeNull();
});

test("thêm rồi bỏ yêu thích", async () => {
    renderCards();
    await rightClick("Bài A");
    await choose("Thêm vào yêu thích");
    expect(favoriteService.addFavoriteSong).toHaveBeenCalledWith(A);
    await rightClick("Bài A");
    await choose("Bỏ khỏi yêu thích");
    expect(favoriteService.removeFavoriteSong).toHaveBeenCalledWith(A);
    expect(favoriteService.getFavoriteSongIds).toHaveBeenCalledTimes(1);
});

test("lưu yêu thích lỗi thì báo và giữ trạng thái cũ", async () => {
    favoriteService.addFavoriteSong.mockRejectedValue(new Error("500"));
    renderCards();
    await rightClick("Bài A");
    await choose("Thêm vào yêu thích");
    expect(toast.error).toHaveBeenCalledWith("Chưa lưu được, thử lại sau");
    await rightClick("Bài A");
    expect(screen.getByRole("menuitem", {name: "Thêm vào yêu thích"})).toBeInTheDocument();
});

test("khách bấm yêu thích: nhắc đăng nhập, không gọi máy chủ", async () => {
    useAuth.mockReturnValue({status: "guest", user: null});
    renderCards();
    await rightClick("Bài A");
    await choose("Thêm vào yêu thích");
    expect(toast.info).toHaveBeenCalledWith("Đăng nhập để lưu bài yêu thích");
    expect(favoriteService.getFavoriteSongIds).not.toHaveBeenCalled();
    expect(favoriteService.addFavoriteSong).not.toHaveBeenCalled();
});

test("sao chép link YouTube", async () => {
    renderCards();
    await rightClick("Bài A");
    await choose("Sao chép link YouTube");
    expect(copy).toHaveBeenCalledWith("https://www.youtube.com/watch?v=abc_123");
});

test("bài từ kết quả tìm kiếm: lấy đủ thông tin rồi mới xếp; không lấy được thì báo", async () => {
    songService.getSongById.mockResolvedValueOnce(A).mockResolvedValueOnce({});
    renderCards([{songId: 1, title: "Bài A", partial: true}]);
    await rightClick("Bài A");
    await choose("Phát tiếp theo");
    expect(play.insertNext).toHaveBeenCalledWith(A);
    await rightClick("Bài A");
    await choose("Phát tiếp theo");
    expect(play.insertNext).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalled();
});

test("bàn phím: mũi tên chuyển mục, Esc chỉ đóng menu chứ không đóng Modal bên dưới", async () => {
    const onCloseModal = jest.fn();
    render(
        <MemoryRouter>
            <SongMenuProvider onOpenNowPlaying={onOpenNowPlaying}>
                <Modal open onClose={onCloseModal} label="Dưới"><SongCard songList={[A]} song={A} index={0}/></Modal>
            </SongMenuProvider>
        </MemoryRouter>
    );
    await rightClick("Bài A");
    const items = screen.getAllByRole("menuitem");
    const press = (key) => fireEvent.keyDown(document.activeElement, {key});
    press("ArrowDown");
    expect(items[0]).toHaveFocus();
    press("ArrowUp");
    expect(items[items.length - 1]).toHaveFocus();
    press("Escape");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onCloseModal).not.toHaveBeenCalled();
    press("Escape");
    expect(onCloseModal).toHaveBeenCalledTimes(1);
});

test("bấm ra ngoài, cuộn trang hoặc bấm tên nghệ sĩ đều đóng menu", async () => {
    renderCards();
    await rightClick("Bài A");
    fireEvent.click(screen.getByTestId("song-menu-backdrop"));
    expect(screen.queryByRole("menu")).toBeNull();
    await rightClick("Bài A");
    fireEvent.scroll(document);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.wheel(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
    await rightClick("Bài A");
    fireEvent.click(within(screen.getByRole("menu")).getByRole("link", {name: "Nghệ sĩ A"}));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
});

test("placeMenu: lật khi tràn và luôn nằm trong màn hình", () => {
    const menu = {width: 280, height: 300};
    const viewport = {width: 1000, height: 700};
    expect(placeMenu({x: 100, y: 100, top: 100}, menu, viewport)).toEqual({left: 100, top: 100});
    expect(placeMenu({x: 990, y: 690, top: 690}, menu, viewport)).toEqual({left: 710, top: 390});
    expect(placeMenu({x: 200, y: 200, top: 200}, menu, {width: 320, height: 320})).toEqual({left: 8, top: 8});
});
