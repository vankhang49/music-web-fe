import React from "react";
import {render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import EventList from "../EventList";
import * as eventService from "../../../../core/services/EventAdminService";
import {toast} from "react-toastify";

jest.mock("../../../../core/services/EventAdminService", () => ({listEvents: jest.fn(), deleteEvent: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

// "Hôm nay" theo giờ Việt Nam, cộng/trừ số ngày.
const day = (offset) => new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Ho_Chi_Minh"})
    .format(new Date(Date.now() + offset * 86400000));

const event = (eventId, name, from, to, extra) => ({
    eventId, name, startDate: day(from), endDate: day(to), backgroundUrl: "https://a.test/b.png",
    songTitle: null, enabled: true, ...extra,
});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    eventService.listEvents.mockResolvedValue([
        event(1, "Gói nay", 0, 0),
        event(2, "Gói mai", 1, 3),
        event(3, "Gói cũ", -5, -1, {songTitle: "Bài thử"}),
        event(4, "Gói tắt", 0, 2, {enabled: false}),
        event(5, "Gói thiếu nền", 0, 0, {backgroundUrl: null}),
    ]);
    eventService.deleteEvent.mockResolvedValue();
});

const renderList = () => render(
    <MemoryRouter initialEntries={["/dashboard/events"]}>
        <Routes>
            <Route path="/dashboard/events" element={<EventList/>}/>
            <Route path="/dashboard/event-create" element={<p>Trang tạo</p>}/>
            <Route path="/dashboard/event-update/:id" element={<p>Trang sửa</p>}/>
        </Routes>
    </MemoryRouter>
);
const rowOf = async (name) => (await screen.findByText(name)).closest("tr");

test("nhãn trạng thái theo ngày hôm nay; gói tắt hiện Tạm tắt", async () => {
    renderList();
    expect(await rowOf("Gói nay")).toHaveTextContent("Đang áp dụng");
    expect(await rowOf("Gói mai")).toHaveTextContent("Sắp tới");
    expect(await rowOf("Gói cũ")).toHaveTextContent("Đã qua");
    expect(await rowOf("Gói cũ")).toHaveTextContent("Bài thử");
    expect(await rowOf("Gói tắt")).toHaveTextContent("Tạm tắt");
    expect(await rowOf("Gói tắt")).not.toHaveTextContent("Đang áp dụng");
    expect(await rowOf("Gói thiếu nền")).toHaveTextContent("Chưa có ảnh nền");
    expect(await rowOf("Gói nay")).not.toHaveTextContent("Chưa có ảnh nền");
});

test("nút Thêm mới và Sửa chuyển trang", async () => {
    renderList();
    await userEvent.click(await screen.findByRole("button", {name: "Sửa Gói nay"}));
    expect(screen.getByText("Trang sửa")).toBeInTheDocument();
});

test("xoá gói: hỏi xác nhận, đồng ý mới gọi DELETE rồi bỏ khỏi danh sách", async () => {
    renderList();
    await userEvent.click(await screen.findByRole("button", {name: "Xoá Gói mai"}));
    let dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Gói mai");
    await userEvent.click(within(dialog).getByRole("button", {name: "Huỷ"}));
    expect(eventService.deleteEvent).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", {name: "Xoá Gói mai"}));
    dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", {name: "Xoá"}));
    await waitFor(() => expect(screen.queryByText("Gói mai")).not.toBeInTheDocument());
    expect(eventService.deleteEvent).toHaveBeenCalledWith(2);
    expect(toast.success).toHaveBeenCalledWith("Đã xoá gói");
});

test("xoá lỗi thì giữ dòng và hiện message của server", async () => {
    eventService.deleteEvent.mockRejectedValue({response: {status: 500, data: {message: "Lỗi thử"}}});
    renderList();
    await userEvent.click(await screen.findByRole("button", {name: "Xoá Gói mai"}));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", {name: "Xoá"}));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Lỗi thử"));
    expect(screen.getByText("Gói mai")).toBeInTheDocument();
});

test("không tải được thì báo lỗi", async () => {
    eventService.listEvents.mockRejectedValue(new Error("x"));
    renderList();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Không tải được danh sách gói sự kiện"));
});
