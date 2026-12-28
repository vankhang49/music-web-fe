import React from "react";
import {render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import BlockedTracks from "../BlockedTracks";
import * as catalogService from "../../../../core/services/CatalogService";
import {toast} from "react-toastify";

jest.mock("../../../../core/services/CatalogService", () => ({getBlocked: jest.fn(), unblock: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const BLOCKED = [
    {itunesTrackId: "123", title: "Bài chặn một", artistName: "Ca sĩ A", blockedAt: "2026-12-28T10:15:30"},
    {itunesTrackId: "456", title: "Bài chặn hai", artistName: "Ca sĩ B", blockedAt: "2026-01-05T23:59:59"},
];

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    catalogService.getBlocked.mockResolvedValue(BLOCKED);
    catalogService.unblock.mockResolvedValue();
});

const openConfirm = async (title) => {
    await userEvent.click(await screen.findByRole("button", {name: `Bỏ chặn ${title}`}));
    return screen.getByRole("dialog");
};
const confirm = (dialog) => userEvent.click(within(dialog).getByRole("button", {name: "Bỏ chặn"}));

test("hiện danh sách bài đã chặn với ngày dd/MM/yyyy", async () => {
    render(<BlockedTracks/>);
    expect(screen.getByRole("heading", {level: 1, name: "Bài đã chặn"})).toBeInTheDocument();
    const row = (await screen.findByText("Bài chặn một")).closest("tr");
    expect(row).toHaveTextContent("Ca sĩ A");
    expect(row).toHaveTextContent("28/12/2026");
    expect(screen.getByText("Bài chặn hai").closest("tr")).toHaveTextContent("05/01/2026");
});

test("Bỏ chặn: hỏi xác nhận rồi mới gọi unblock và bỏ dòng", async () => {
    render(<BlockedTracks/>);
    let dialog = await openConfirm("Bài chặn một");
    expect(dialog).toHaveTextContent("Bài chặn một");
    await userEvent.click(within(dialog).getByRole("button", {name: "Huỷ"}));
    expect(catalogService.unblock).not.toHaveBeenCalled();

    dialog = await openConfirm("Bài chặn một");
    await confirm(dialog);
    await waitFor(() => expect(screen.queryByText("Bài chặn một")).not.toBeInTheDocument());
    expect(catalogService.unblock).toHaveBeenCalledWith("123");
    expect(screen.getByText("Bài chặn hai")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Đã bỏ chặn bài");
});

test("404 (đã được bỏ chặn) vẫn bỏ dòng, không báo lỗi", async () => {
    catalogService.unblock.mockRejectedValue({response: {status: 404}});
    render(<BlockedTracks/>);
    await confirm(await openConfirm("Bài chặn một"));
    await waitFor(() => expect(screen.queryByText("Bài chặn một")).not.toBeInTheDocument());
    expect(toast.error).not.toHaveBeenCalled();
});

test("lỗi khác thì giữ dòng và báo lỗi", async () => {
    catalogService.unblock.mockRejectedValue({response: {status: 500}});
    render(<BlockedTracks/>);
    await confirm(await openConfirm("Bài chặn một"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Bỏ chặn thất bại, thử lại sau"));
    expect(screen.getByText("Bài chặn một")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("đang bỏ chặn thì không đóng được hộp xác nhận", async () => {
    let finish;
    catalogService.unblock.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    render(<BlockedTracks/>);
    const dialog = await openConfirm("Bài chặn một");
    await confirm(dialog);
    expect(within(dialog).getByRole("button", {name: "Huỷ"})).toBeDisabled();
    await userEvent.click(screen.getByTestId("modal-backdrop"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    finish();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("không tải được thì bảng rỗng và báo lỗi", async () => {
    catalogService.getBlocked.mockRejectedValue(new Error("x"));
    render(<BlockedTracks/>);
    expect(await screen.findByText("Chưa có bài nào bị chặn")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Không tải được danh sách bài đã chặn");
});
