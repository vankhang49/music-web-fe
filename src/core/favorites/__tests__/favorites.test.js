import axiosClient from "../../../utils/axiosClient";
import {addFavoriteSong, getFavoriteSongIds, removeFavoriteSong} from "../../services/FavoriteService";
import {favorites} from "../favorites";

jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {get: jest.fn(), post: jest.fn(), delete: jest.fn()}}));

const song = {songId: 1, title: "A", artists: [{artistName: "x"}], lyrics: "dài"};
const withIds = (...ids) => axiosClient.get.mockResolvedValue({data: {content: ids.map((songId) => ({songId}))}});

beforeEach(() => {
    favorites.song.reset();
    axiosClient.post.mockResolvedValue({});
    axiosClient.delete.mockResolvedValue({});
});

test("chỉ gửi songId và title", async () => {
    await addFavoriteSong(song);
    expect(axiosClient.post).toHaveBeenCalledWith("favorites/song", {songId: 1, title: "A"});
    await removeFavoriteSong(song);
    expect(axiosClient.delete).toHaveBeenCalledWith("favorites/song", {data: {songId: 1, title: "A"}});
});

test("404 là chưa có bài nào; lỗi khác thì ném ra", async () => {
    axiosClient.get.mockRejectedValueOnce({response: {status: 404}});
    await expect(getFavoriteSongIds()).resolves.toEqual([]);
    axiosClient.get.mockRejectedValueOnce({response: {status: 500}});
    await expect(getFavoriteSongIds()).rejects.toBeTruthy();
});

test("bài đã thích (danh sách chưa kịp tải) hoặc bấm hai lần liền: không gửi trùng", async () => {
    withIds(1);
    await favorites.song.set(5, song, true);
    expect(axiosClient.post).not.toHaveBeenCalled();
    const other = {songId: 2, title: "B"};
    await Promise.all([favorites.song.set(5, other, true), favorites.song.set(5, other, true)]);
    expect(axiosClient.post).toHaveBeenCalledTimes(1);
});

test("đổi người dùng thì hỏi lại; tải lỗi thì lần sau thử lại", async () => {
    withIds(1);
    await favorites.song.set(5, song, true);
    withIds();
    await favorites.song.set(6, song, true);
    expect(axiosClient.post).toHaveBeenCalledTimes(1);
    axiosClient.get.mockRejectedValueOnce(new Error("mạng"));
    await expect(favorites.song.set(7, song, true)).rejects.toThrow("mạng");
    await favorites.song.set(7, song, true);
    expect(axiosClient.post).toHaveBeenCalledTimes(2);
});
