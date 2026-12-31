import React from "react";
import {act, render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import SongList from "../SongList";
import * as songService from "../../../../core/services/SongService";
import * as searchService from "../../../../core/services/SearchService";
import * as catalogService from "../../../../core/services/CatalogService";
import {toast} from "react-toastify";

jest.mock("react-router-dom", () => ({useNavigate: () => jest.fn()}), {virtual: true});
jest.mock("../../../../core/services/SongService", () => ({getAllSongsWithPage: jest.fn(), deleteSong: jest.fn()}));
jest.mock("../../../../core/services/SearchService", () => ({searchCatalog: jest.fn()}));
jest.mock("../../../../core/services/CatalogService", () => ({addTrack: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const CONFIRM = "Xoá bài này? Lượt nghe, yêu thích và bình luận của bài cũng bị xoá.";
const song = (songId, title) => ({songId, title, source: "YOUTUBE", genres: [], artists: []});

const TRACK = {itunesTrackId: 111, title: "Lạ lùng", artistName: "Nghệ sĩ kho", albumTitle: "Đĩa thử", artworkUrl: "", releaseYear: 2020};
const ADD = "Thêm vào hệ thống";
const typeSearch = (text) => userEvent.type(screen.getByRole("searchbox", {name: "Tìm kiếm bài hát"}), text);
const wait = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    songService.getAllSongsWithPage.mockResolvedValue({content: [song(1, "Bài một"), song(2, "Bài hai")], totalPages: 1});
    songService.deleteSong.mockResolvedValue();
    searchService.searchCatalog.mockResolvedValue([TRACK]);
    catalogService.addTrack.mockResolvedValue({songId: 9});
});

const openConfirm = async (title) => {
    await userEvent.click(await screen.findByRole("button", {name: `Xoá ${title}`}));
    return screen.getByRole("dialog");
};

test("bấm xoá mở hộp xác nhận, chưa gọi API; Huỷ thì đóng", async () => {
    render(<SongList/>);
    const dialog = await openConfirm("Bài một");
    expect(dialog).toHaveTextContent(CONFIRM);
    await userEvent.click(within(dialog).getByRole("button", {name: "Huỷ"}));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(songService.deleteSong).not.toHaveBeenCalled();
});

test("xác nhận thì gọi deleteSong, hiện toast và tải lại danh sách", async () => {
    render(<SongList/>);
    const dialog = await openConfirm("Bài một");
    songService.getAllSongsWithPage.mockResolvedValue({content: [song(2, "Bài hai")], totalPages: 1});
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));

    await waitFor(() => expect(screen.queryByText("Bài một")).not.toBeInTheDocument());
    expect(songService.deleteSong).toHaveBeenCalledWith(1);
    expect(toast.success).toHaveBeenCalledWith("Đã xoá bài");
    expect(songService.getAllSongsWithPage).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("xoá lỗi thì báo message của BE, không báo thành công", async () => {
    songService.deleteSong.mockRejectedValue({message: "Không tìm thấy bài hát"});
    render(<SongList/>);
    const dialog = await openConfirm("Bài một");
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Không tìm thấy bài hát"));
    expect(toast.success).not.toHaveBeenCalled();
});

test("xoá bài cuối của trang sau thì lùi về trang trước", async () => {
    songService.getAllSongsWithPage.mockImplementation((search, page) => Promise.resolve(
        {content: page === 2 ? [song(3, "Bài ba")] : [song(1, "Bài một")], totalPages: 2}));
    render(<SongList/>);
    await userEvent.click(await screen.findByRole("button", {name: "2"}));
    const dialog = await openConfirm("Bài ba");
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));

    expect(await screen.findByText("Bài một")).toBeInTheDocument();
    expect(songService.getAllSongsWithPage).toHaveBeenLastCalledWith("", 1);
});

test("xoá lỗi (bài đã bị người khác xoá) vẫn tải lại danh sách", async () => {
    songService.deleteSong.mockRejectedValue({message: "Không tìm thấy bài hát"});
    render(<SongList/>);
    const dialog = await openConfirm("Bài một");
    songService.getAllSongsWithPage.mockResolvedValue({content: [song(2, "Bài hai")], totalPages: 1});
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));

    await waitFor(() => expect(screen.queryByText("Bài một")).not.toBeInTheDocument());
    expect(songService.getAllSongsWithPage).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("đang xoá thì không đóng được hộp xác nhận", async () => {
    let finish;
    songService.deleteSong.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    render(<SongList/>);
    const dialog = await openConfirm("Bài một");
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));

    const cancel = within(dialog).getByRole("button", {name: "Huỷ"});
    expect(cancel).toBeDisabled();
    await userEvent.click(cancel);
    await userEvent.click(within(dialog).getByRole("button", {name: "Đóng"}));
    userEvent.keyboard("{esc}");
    await userEvent.click(screen.getByTestId("modal-backdrop"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    finish();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});


test("tìm \"lạ lùng\" thì hiện mục kho nhạc và nút Thêm vào hệ thống", async () => {
    render(<SongList/>);
    await typeSearch("  lạ lùng ");

    expect(await screen.findByRole("button", {name: ADD})).toBeEnabled();
    expect(screen.getByRole("heading", {name: "Thêm từ kho nhạc"})).toBeInTheDocument();
    expect(screen.getByText("Nghệ sĩ kho")).toBeInTheDocument();
    expect(searchService.searchCatalog).toHaveBeenCalledTimes(1);
    expect(searchService.searchCatalog).toHaveBeenCalledWith("lạ lùng");
});

test("dưới 2 ký tự thì không tìm trong kho nhạc", async () => {
    render(<SongList/>);
    await typeSearch(" l ");
    await wait(700);

    expect(searchService.searchCatalog).not.toHaveBeenCalled();
    expect(screen.queryByText("Thêm từ kho nhạc")).not.toBeInTheDocument();
});

test("kết quả của từ khoá cũ về muộn thì bỏ", async () => {
    let finishOld;
    searchService.searchCatalog
        .mockReturnValueOnce(new Promise((resolve) => { finishOld = resolve; }))
        .mockResolvedValue([{...TRACK, itunesTrackId: 222, title: "Bài mới hơn"}]);
    render(<SongList/>);
    await typeSearch("la");
    await wait(700);
    await typeSearch(" lung");
    expect(await screen.findByText("Bài mới hơn")).toBeInTheDocument();

    await act(async () => finishOld([TRACK]));
    expect(screen.queryByText("Lạ lùng")).not.toBeInTheDocument();
    expect(screen.getByText("Bài mới hơn")).toBeInTheDocument();
});

test("thêm thành công: nút thành Đã thêm, bị vô hiệu, bảng tải lại", async () => {
    let finish;
    catalogService.addTrack.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    render(<SongList/>);
    await typeSearch("lạ lùng");
    const button = await screen.findByRole("button", {name: ADD});
    await userEvent.click(button);
    expect(button).toBeDisabled();
    expect(catalogService.addTrack).toHaveBeenCalledWith(111);
    songService.getAllSongsWithPage.mockResolvedValue({content: [song(9, "Bài vừa thêm")], totalPages: 1});
    await act(async () => finish({songId: 9}));

    expect(screen.getByRole("button", {name: "Đã thêm"})).toBeDisabled();
    expect(await screen.findByText("Bài vừa thêm")).toBeInTheDocument();
    expect(songService.getAllSongsWithPage).toHaveBeenCalledTimes(2);
});

test.each([
    [401, "Đăng nhập để nghe bài này"],
    [404, "Chưa tìm được bản phát cho bài này"],
    [429, "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai"],
    [500, "Không phát được bài này, thử lại sau"],
])("thêm lỗi %i thì toast đúng câu, nút bấm lại được", async (status, message) => {
    catalogService.addTrack.mockRejectedValue({response: {status}});
    render(<SongList/>);
    await typeSearch("lạ lùng");
    await userEvent.click(await screen.findByRole("button", {name: ADD}));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(screen.getByRole("button", {name: ADD})).toBeEnabled();
    expect(songService.getAllSongsWithPage).toHaveBeenCalledTimes(1);
});
