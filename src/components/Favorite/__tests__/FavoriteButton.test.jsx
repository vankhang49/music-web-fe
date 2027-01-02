import React from "react";
import "@testing-library/jest-dom";
import {act, fireEvent, render, screen} from "@testing-library/react";
import {toast} from "react-toastify";
import axiosClient from "../../../utils/axiosClient";
import {useAuth} from "../../../core/contexts/AuthContext";
import {favorites} from "../../../core/favorites/favorites";
import {FavoriteButton} from "../FavoriteButton";

jest.mock("react-toastify", () => ({toast: {error: jest.fn(), info: jest.fn(), success: jest.fn()}}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {get: jest.fn(), post: jest.fn(), delete: jest.fn()}}));

const ALBUM = {albumId: 7, title: "KIM", coverImageUrl: "k.jpg", songs: [{songId: 1}], artists: [{artistName: "Chillies"}]};
const message = (fn) => fn.mock.calls.pop()[0].props;

beforeEach(() => {
    favorites.song.reset();
    favorites.album.reset();
    useAuth.mockReturnValue({status: "authenticated", user: {userId: 5}});
    axiosClient.get.mockResolvedValue({data: {content: []}});
    axiosClient.post.mockResolvedValue({});
    axiosClient.delete.mockResolvedValue({});
});

const renderTwo = async () => {
    await act(async () => {
        render(<><FavoriteButton kind="album" item={ALBUM}/><FavoriteButton kind="album" item={ALBUM}/></>);
    });
};
const click = (name) => act(async () => {
    fireEvent.click(screen.getAllByRole("button", {name})[0]);
});

test("album: bấm tim thì lưu, mọi nút của album cùng sáng; bấm lại thì bỏ", async () => {
    await renderTwo();
    expect(axiosClient.get.mock.calls).toEqual([["albums/favorites?size=1000"]]);
    await click("Thêm vào yêu thích");
    expect(axiosClient.post.mock.calls).toEqual([["favorites/album", {albumId: 7, title: "KIM"}]]);
    expect(message(toast.success)).toEqual({song: ALBUM, message: "Đã thêm vào yêu thích"});
    const on = screen.getAllByRole("button", {name: "Bỏ khỏi yêu thích"});
    expect(on).toHaveLength(2);
    on.forEach((b) => expect(b).toHaveAttribute("aria-pressed", "true"));
    await click("Bỏ khỏi yêu thích");
    expect(axiosClient.delete.mock.calls).toEqual([["favorites/album", {data: {albumId: 7, title: "KIM"}}]]);
    expect(screen.getAllByRole("button", {name: "Thêm vào yêu thích"})).toHaveLength(2);
});

test("album đã thích từ trước thì tim sáng sẵn", async () => {
    axiosClient.get.mockResolvedValue({data: {content: [{albumId: 7}]}});
    await renderTwo();
    expect(screen.getAllByRole("button", {name: "Bỏ khỏi yêu thích"})).toHaveLength(2);
});

test("lưu lỗi: báo lỗi và trả tim về như cũ", async () => {
    axiosClient.post.mockRejectedValue({response: {status: 500}});
    await renderTwo();
    await click("Thêm vào yêu thích");
    expect(toast.error).toHaveBeenCalledWith("Chưa lưu được, thử lại sau");
    expect(screen.queryByRole("button", {name: "Bỏ khỏi yêu thích"})).toBeNull();
});

test("khách: nhắc đăng nhập, không gọi máy chủ", async () => {
    useAuth.mockReturnValue({status: "guest", user: null});
    await renderTwo();
    await click("Thêm vào yêu thích");
    expect(toast.info).toHaveBeenCalledWith("Đăng nhập để lưu album yêu thích");
    expect(axiosClient.get).not.toHaveBeenCalled();
    expect(axiosClient.post).not.toHaveBeenCalled();
});
