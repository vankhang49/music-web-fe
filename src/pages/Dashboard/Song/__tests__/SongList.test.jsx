import React from "react";
import {render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import SongList from "../SongList";
import * as songService from "../../../../core/services/SongService";
import {toast} from "react-toastify";

jest.mock("react-router-dom", () => ({useNavigate: () => jest.fn()}), {virtual: true});
jest.mock("../../../../core/services/SongService", () => ({getAllSongsWithPage: jest.fn(), deleteSong: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const CONFIRM = "Xoá bài này? Lượt nghe, yêu thích và bình luận của bài cũng bị xoá.";
const song = (songId, title) => ({songId, title, source: "YOUTUBE", genres: [], artists: []});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    songService.getAllSongsWithPage.mockResolvedValue({content: [song(1, "Bài một"), song(2, "Bài hai")], totalPages: 1});
    songService.deleteSong.mockResolvedValue();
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
