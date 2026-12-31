import React from "react";
import {act, render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import FeedSources from "../FeedSources";
import * as feedService from "../../../../core/services/FeedSourceService";
import * as genreService from "../../../../core/services/GenreService";
import {toast} from "react-toastify";

jest.mock("../../../../core/services/FeedSourceService", () => ({
    list: jest.fn(), create: jest.fn(), update: jest.fn(), remove: jest.fn(), sync: jest.fn(), status: jest.fn(),
}));
jest.mock("../../../../core/services/GenreService", () => ({getAllGenre: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const CONFIRM = "Xoá nguồn này? Bài đã nhập vẫn giữ lại.";
const PLAYLIST = {
    feedSourceId: 1, type: "PLAYLIST", youtubeId: "PLthu", title: "Danh sách thử", genreId: 1, genreName: "VPOP",
    enabled: true, lastSyncAt: "2026-12-26T03:00:00", lastAddedCount: 12, lastError: null,
    url: "https://www.youtube.com/playlist?list=PLthu",
};
const CHANNEL = {
    feedSourceId: 2, type: "CHANNEL", youtubeId: "UCthu", title: "Kênh thử", genreId: null, genreName: null,
    enabled: false, lastSyncAt: null, lastAddedCount: 0, lastError: "Không tìm thấy kênh trên YouTube",
    url: "https://www.youtube.com/channel/UCthu",
};
const idle = (extra) => ({running: false, lastRunAt: "2026-12-26T03:00:00", lastRunAdded: 7, notice: null, ...extra});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    feedService.list.mockResolvedValue([PLAYLIST, CHANNEL]);
    feedService.status.mockResolvedValue(idle());
    feedService.create.mockResolvedValue({});
    feedService.update.mockImplementation((id, body) => Promise.resolve({...(id === 1 ? PLAYLIST : CHANNEL), ...body}));
    feedService.remove.mockResolvedValue();
    feedService.sync.mockResolvedValue();
    genreService.getAllGenre.mockResolvedValue([{genreId: 1, genreName: "VPOP"}, {genreId: 2, genreName: "KPOP"}]);
});

afterEach(() => jest.useRealTimers());

const rowOf = async (title) => (await screen.findByRole("link", {name: title})).closest("tr");
const syncButton = () => screen.getByRole("button", {name: /^(Cập nhật ngay|Đang cập nhật…)$/});

test("hiện bảng nguồn kèm link, loại, thể loại, lần cập nhật và lỗi", async () => {
    render(<FeedSources/>);
    expect(screen.getByRole("heading", {level: 1, name: "Nguồn tự động"})).toBeInTheDocument();
    const playlist = await rowOf("Danh sách thử");
    expect(within(playlist).getByRole("link")).toHaveAttribute("href", PLAYLIST.url);
    expect(playlist).toHaveTextContent("Playlist");
    expect(playlist).toHaveTextContent("26/12 03:00 +12 bài");
    expect(within(playlist).getByRole("combobox")).toHaveValue("1");
    expect(within(playlist).getByRole("switch")).toBeChecked();

    const channel = await rowOf("Kênh thử");
    expect(channel).toHaveTextContent("Kênh");
    expect(channel).toHaveTextContent("Chưa cập nhật");
    expect(within(channel).getByText("Không tìm thấy kênh trên YouTube")).toHaveClass("text-down");
    expect(within(channel).getByRole("switch")).not.toBeChecked();
});

test("hiện notice của máy chủ khi tải trang", async () => {
    feedService.status.mockResolvedValue(idle({notice: "Chưa cấu hình YouTube API"}));
    render(<FeedSources/>);
    expect(await screen.findByText("Chưa cấu hình YouTube API")).toBeInTheDocument();
});

test("tải danh sách lỗi thì hiện message", async () => {
    feedService.list.mockRejectedValue({status: 503, message: "Chưa cấu hình YouTube API"});
    render(<FeedSources/>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa cấu hình YouTube API");
});

const openAdd = async () => {
    await userEvent.click(screen.getByRole("button", {name: "+ Thêm nguồn"}));
    return screen.getByRole("dialog");
};

test("thêm nguồn thành công thì đóng hộp thoại và tải lại danh sách", async () => {
    render(<FeedSources/>);
    await rowOf("Danh sách thử");
    const dialog = await openAdd();
    userEvent.type(within(dialog).getByLabelText("Link kênh hoặc playlist"), " https://www.youtube.com/@thu ");
    userEvent.selectOptions(within(dialog).getByLabelText("Thể loại"), "2");
    await userEvent.click(within(dialog).getByRole("button", {name: "Thêm"}));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(feedService.create).toHaveBeenCalledWith({url: "https://www.youtube.com/@thu", genreId: 2});
    expect(feedService.list).toHaveBeenCalledTimes(2);
});

test("thêm trùng (409) thì hiện 'Nguồn này đã có' trong hộp thoại", async () => {
    feedService.create.mockRejectedValue({status: 409, message: "Nguồn này đã có"});
    render(<FeedSources/>);
    await rowOf("Danh sách thử");
    const dialog = await openAdd();
    userEvent.type(within(dialog).getByLabelText("Link kênh hoặc playlist"), "https://www.youtube.com/@thu");
    await userEvent.click(within(dialog).getByRole("button", {name: "Thêm"}));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Nguồn này đã có");
    expect(feedService.create).toHaveBeenCalledWith({url: "https://www.youtube.com/@thu", genreId: null});
    expect(feedService.list).toHaveBeenCalledTimes(1);
});

test("bật/tắt gọi update", async () => {
    render(<FeedSources/>);
    const toggle = within(await rowOf("Danh sách thử")).getByRole("switch");
    await userEvent.click(toggle);
    expect(feedService.update).toHaveBeenCalledWith(1, {enabled: false});
    await waitFor(() => expect(toggle).not.toBeChecked());
});

test("bật/tắt lỗi thì giữ nguyên công tắc và báo lỗi", async () => {
    feedService.update.mockRejectedValue({message: "Không lưu được"});
    render(<FeedSources/>);
    const toggle = within(await rowOf("Danh sách thử")).getByRole("switch");
    await userEvent.click(toggle);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Không lưu được"));
    expect(toggle).toBeChecked();
});

test("đổi thể loại gọi update; không có lựa chọn bỏ thể loại", async () => {
    render(<FeedSources/>);
    const select = within(await rowOf("Danh sách thử")).getByRole("combobox");
    await waitFor(() => expect(within(select).getAllByRole("option")).toHaveLength(2));
    userEvent.selectOptions(select, "2");
    expect(feedService.update).toHaveBeenCalledWith(1, {genreId: 2});
    await waitFor(() => expect(select).toHaveValue("2"));
    // Nguồn chưa có thể loại: chỉ có dòng giữ chỗ không chọn lại được.
    const empty = within(await rowOf("Kênh thử")).getByRole("option", {name: "—"});
    expect(empty).toBeDisabled();
});

test("xoá phải xác nhận", async () => {
    render(<FeedSources/>);
    await userEvent.click(await screen.findByRole("button", {name: "Xoá Kênh thử"}));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(CONFIRM);
    await userEvent.click(within(dialog).getByRole("button", {name: "Huỷ"}));
    expect(feedService.remove).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", {name: "Xoá Kênh thử"}));
    feedService.list.mockResolvedValue([PLAYLIST]);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", {name: "Xoá"}));

    await waitFor(() => expect(screen.queryByRole("link", {name: "Kênh thử"})).not.toBeInTheDocument());
    expect(feedService.remove).toHaveBeenCalledWith(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

const poll = () => act(async () => { jest.advanceTimersByTime(3000); });
const startSync = async () => {
    await rowOf("Danh sách thử");
    await act(async () => { userEvent.click(syncButton()); });
};

test("cập nhật ngay: vô hiệu nút, hỏi mỗi 3 giây tới khi xong rồi toast và tải lại", async () => {
    jest.useFakeTimers();
    render(<FeedSources/>);
    await startSync();
    expect(feedService.sync).toHaveBeenCalledTimes(1);
    expect(syncButton()).toHaveTextContent("Đang cập nhật…");
    expect(syncButton()).toBeDisabled();
    const before = feedService.status.mock.calls.length;

    feedService.status.mockResolvedValue(idle({running: true}));
    await poll();
    expect(feedService.status).toHaveBeenCalledTimes(before + 1);
    expect(syncButton()).toBeDisabled();
    expect(toast.success).not.toHaveBeenCalled();

    feedService.status.mockResolvedValue(idle({lastRunAt: "2026-12-26T04:00:00", lastRunAdded: 5}));
    await poll();
    expect(toast.success).toHaveBeenCalledWith("Đã thêm 5 bài mới");
    expect(syncButton()).toHaveTextContent("Cập nhật ngay");
    expect(syncButton()).toBeEnabled();
    expect(feedService.list).toHaveBeenCalledTimes(2);

    await poll();
    expect(feedService.status).toHaveBeenCalledTimes(before + 2);
});

test("lastRunAt không đổi thì không toast số cũ, hiện notice", async () => {
    jest.useFakeTimers();
    render(<FeedSources/>);
    await startSync();
    feedService.status.mockResolvedValue(idle({notice: "Hết hạn mức YouTube, tạm dừng tới 15:00"}));
    await poll();

    expect(screen.getByText("Hết hạn mức YouTube, tạm dừng tới 15:00")).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
    expect(syncButton()).toBeEnabled();
});

test("mốc so sánh lấy lúc bấm, không phải lúc tải trang", async () => {
    jest.useFakeTimers();
    render(<FeedSources/>);
    await rowOf("Danh sách thử");
    // Lịch tự động đã chạy sau khi tải trang; lượt bấm tay không tạo lượt mới.
    feedService.status.mockResolvedValue(idle({lastRunAt: "2026-12-26T03:05:00", lastRunAdded: 2}));
    await startSync();
    await poll();
    expect(toast.success).not.toHaveBeenCalled();
});

test("đang có lượt khác chạy (409): báo lỗi và vẫn chờ tới khi xong", async () => {
    jest.useFakeTimers();
    feedService.sync.mockRejectedValue({status: 409, message: "Đang cập nhật, thử lại sau"});
    render(<FeedSources/>);
    await startSync();
    expect(toast.error).toHaveBeenCalledWith("Đang cập nhật, thử lại sau");
    expect(syncButton()).toBeDisabled();
});

test("mở trang khi đang chạy thì chờ xong và tải lại, không toast; rời trang thì dừng hỏi", async () => {
    jest.useFakeTimers();
    feedService.status.mockResolvedValue(idle({running: true}));
    const {unmount} = render(<FeedSources/>);
    await rowOf("Danh sách thử");
    await waitFor(() => expect(syncButton()).toBeDisabled());
    feedService.status.mockResolvedValue(idle({lastRunAt: "2026-12-26T04:00:00"}));
    await poll();
    expect(syncButton()).toBeEnabled();
    expect(feedService.list).toHaveBeenCalledTimes(2);
    expect(toast.success).not.toHaveBeenCalled();

    feedService.status.mockResolvedValue(idle({running: true}));
    await act(async () => { userEvent.click(syncButton()); });
    unmount();
    const calls = feedService.status.mock.calls.length;
    await poll();
    expect(feedService.status).toHaveBeenCalledTimes(calls);
});
