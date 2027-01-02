import React from "react";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import EventForm from "../EventForm";
import * as eventService from "../../../../core/services/EventAdminService";
import * as songService from "../../../../core/services/SongService";
import * as searchService from "../../../../core/services/SearchService";
import * as catalogService from "../../../../core/services/CatalogService";
import {toast} from "react-toastify";

jest.mock("../../../../core/services/EventAdminService", () => ({
    listEvents: jest.fn(), createEvent: jest.fn(), updateEvent: jest.fn(),
    uploadEventImage: jest.fn(), setEventImageLink: jest.fn(), removeEventFrame: jest.fn(),
}));
jest.mock("../../../../core/services/SongService", () => ({getAllSongsWithPage: jest.fn()}));
jest.mock("../../../../core/services/SearchService", () => ({searchCatalog: jest.fn()}));
jest.mock("../../../../core/services/CatalogService", () => ({addTrack: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const EVENT = {
    eventId: 7, name: "Gói thử", message: "Chào", startDate: "2026-02-01", endDate: "2026-02-05",
    backgroundUrl: "https://a.test/nen.png", frameUrl: null, songId: null, songTitle: null, enabled: true,
};

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    eventService.listEvents.mockResolvedValue([EVENT]);
    eventService.createEvent.mockImplementation(async (body) => ({...EVENT, ...body, eventId: 7, backgroundUrl: null}));
    eventService.updateEvent.mockImplementation(async (id, body) => ({...EVENT, ...body, backgroundUrl: EVENT.backgroundUrl}));
    songService.getAllSongsWithPage.mockResolvedValue({content: [{songId: 42, title: "Bài trong kho", artists: []}]});
    searchService.searchCatalog.mockResolvedValue([]);
});

const renderForm = (path) => render(
    <MemoryRouter initialEntries={[path]}>
        <Routes>
            <Route path="/dashboard/event-create" element={<EventForm/>}/>
            <Route path="/dashboard/event-update/:id" element={<EventForm/>}/>
        </Routes>
    </MemoryRouter>
);
const fill = (name, start, end) => {
    fireEvent.change(screen.getByLabelText("Tên gói"), {target: {value: name}});
    fireEvent.change(screen.getByLabelText("Ngày bắt đầu"), {target: {value: start}});
    fireEvent.change(screen.getByLabelText("Ngày kết thúc"), {target: {value: end}});
};
const save = () => userEvent.click(screen.getByRole("button", {name: "Lưu"}));
const openEdit = async () => {
    renderForm("/dashboard/event-update/7");
    await screen.findByDisplayValue("Gói thử");
};

test("tạo gói: chưa có ô ảnh; lưu xong sang trang sửa mới có ô ảnh", async () => {
    eventService.listEvents.mockResolvedValue([{...EVENT, backgroundUrl: null, name: "Gói mới"}]);
    renderForm("/dashboard/event-create");
    expect(screen.queryByRole("region", {name: "Ảnh nền sự kiện"})).not.toBeInTheDocument();
    fill("  Gói mới ", "2026-02-01", "2026-02-01");
    await save();
    expect(await screen.findByRole("region", {name: "Ảnh nền sự kiện"})).toBeInTheDocument();
    expect(screen.getByRole("region", {name: "Khung ảnh đại diện"})).toBeInTheDocument();
    expect(screen.getByRole("heading", {level: 1, name: "Sửa gói sự kiện"})).toBeInTheDocument();
    expect(eventService.createEvent).toHaveBeenCalledWith({
        name: "Gói mới", message: "", startDate: "2026-02-01", endDate: "2026-02-01",
        backgroundUrl: null, frameUrl: null, songId: null, enabled: true,
    });
});

test.each([
    ["  ", "2026-02-01", "2026-02-02", "Tên gói phải có từ 1 đến 100 ký tự"],
    ["a".repeat(101), "2026-02-01", "2026-02-02", "Tên gói phải có từ 1 đến 100 ký tự"],
    ["Gói", "", "2026-02-02", "Phải chọn ngày bắt đầu và ngày kết thúc"],
    ["Gói", "2026-02-03", "2026-02-02", "Ngày bắt đầu phải trước hoặc trùng ngày kết thúc"],
])("kiểm tra phía FE (%#): báo lỗi, không gọi API", async (name, start, end, message) => {
    renderForm("/dashboard/event-create");
    fill(name, start, end);
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(eventService.createEvent).not.toHaveBeenCalled();
});

test("lời chào quá 300 ký tự: báo lỗi", async () => {
    renderForm("/dashboard/event-create");
    fill("Gói", "2026-02-01", "2026-02-02");
    fireEvent.change(screen.getByLabelText("Lời chào"), {target: {value: "a".repeat(301)}});
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent("Lời chào dài tối đa 300 ký tự");
    expect(eventService.createEvent).not.toHaveBeenCalled();
});

test("server trả 409 thì hiện message của server", async () => {
    eventService.createEvent.mockRejectedValue({response: {status: 409, data: {message: 'Trùng ngày với gói "Gói thử"'}}});
    renderForm("/dashboard/event-create");
    fill("Gói khác", "2026-02-01", "2026-02-02");
    await save();
    expect(await screen.findByRole("alert")).toHaveTextContent('Trùng ngày với gói "Gói thử"');
    expect(screen.getByRole("button", {name: "Lưu"})).toBeEnabled();
});

test("chọn bài trong kho thì gửi songId; bỏ chọn thì gửi null", async () => {
    await openEdit();
    await userEvent.type(screen.getByRole("searchbox", {name: "Tìm bài hát sự kiện"}), "kho & vui");
    await userEvent.click(await screen.findByRole("button", {name: "Chọn Bài trong kho"}, {timeout: 3000}));
    expect(songService.getAllSongsWithPage).toHaveBeenLastCalledWith(encodeURIComponent("kho & vui"), 1);
    await save();
    await waitFor(() => expect(eventService.updateEvent).toHaveBeenCalledWith("7", expect.objectContaining({songId: 42})));

    await userEvent.click(screen.getByRole("button", {name: "Bỏ Bài trong kho"}));
    await waitFor(() => expect(screen.getByRole("button", {name: "Lưu"})).toBeEnabled());
    await save();
    await waitFor(() => expect(eventService.updateEvent).toHaveBeenLastCalledWith("7", expect.objectContaining({songId: null})));
});

const typeSong = (text) => userEvent.type(screen.getByRole("searchbox", {name: "Tìm bài hát sự kiện"}), text);
const TRACK = {itunesTrackId: 111, title: "Tết bài kho nhạc", artistName: "Nghệ sĩ kho"};

test("bài chưa có trong hệ thống: lấy từ kho nhạc, thêm rồi gắn vào gói", async () => {
    songService.getAllSongsWithPage.mockResolvedValue({content: []});
    searchService.searchCatalog.mockResolvedValue([TRACK]);
    catalogService.addTrack.mockResolvedValue({songId: 90, title: "Tết bài kho nhạc"});
    await openEdit();
    await typeSong("Tết");
    await userEvent.click(await screen.findByRole("button", {name: /Tết bài kho nhạc/}));
    await waitFor(() => expect(screen.queryByText("Thêm từ kho nhạc")).not.toBeInTheDocument());
    expect(searchService.searchCatalog).toHaveBeenCalledWith("Tết");
    expect(catalogService.addTrack).toHaveBeenCalledWith(111);
    await save();
    await waitFor(() => expect(eventService.updateEvent).toHaveBeenCalledWith("7", expect.objectContaining({songId: 90})));
});

test("thêm từ kho nhạc lỗi thì báo; cả hai nơi không có thì báo không tìm thấy", async () => {
    songService.getAllSongsWithPage.mockResolvedValue({content: []});
    searchService.searchCatalog.mockResolvedValue([TRACK]);
    catalogService.addTrack.mockRejectedValue({response: {status: 404}});
    await openEdit();
    await typeSong("Tết");
    await userEvent.click(await screen.findByRole("button", {name: /Tết bài kho nhạc/}));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Chưa tìm được bản phát cho bài này"));
    expect(screen.queryByText("Không tìm thấy bài hát")).not.toBeInTheDocument();
    searchService.searchCatalog.mockResolvedValue([]);
    await typeSong(" xyz");
    expect(await screen.findByText("Không tìm thấy bài hát")).toBeInTheDocument();
});

test("trang sửa nạp dữ liệu; tắt gói gửi enabled false và không gửi lại link ảnh", async () => {
    eventService.listEvents.mockResolvedValue([{...EVENT, songId: 9, songTitle: "Bài cũ"}]);
    await openEdit();
    expect(screen.getByLabelText("Lời chào")).toHaveValue("Chào");
    expect(screen.getByLabelText("Ngày kết thúc")).toHaveValue("2026-02-05");
    expect(screen.getByRole("button", {name: "Bỏ Bài cũ"})).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Bật gói"));
    await save();
    await waitFor(() => expect(eventService.updateEvent).toHaveBeenCalledWith("7",
        expect.objectContaining({enabled: false, songId: 9, backgroundUrl: null, frameUrl: null})));
});

test("ảnh nền không có nút gỡ; khung gỡ được và xem trước trên avatar mẫu", async () => {
    eventService.listEvents.mockResolvedValue([{...EVENT, frameUrl: "https://a.test/khung.png"}]);
    eventService.removeEventFrame.mockResolvedValue();
    await openEdit();
    const background = screen.getByRole("region", {name: "Ảnh nền sự kiện"});
    expect(within(background).queryByRole("button", {name: "Gỡ ảnh"})).not.toBeInTheDocument();
    const frame = screen.getByRole("region", {name: "Khung ảnh đại diện"});
    expect(within(frame).getByAltText("Xem trước khung trên ảnh đại diện mẫu")).toBeInTheDocument();
    expect(frame.querySelector("[data-avatar-frame]")).toHaveAttribute("src", "https://a.test/khung.png");
    await userEvent.click(within(frame).getByRole("button", {name: "Gỡ ảnh"}));
    await waitFor(() => expect(frame.querySelector("[data-avatar-frame]")).not.toBeInTheDocument());
    expect(eventService.removeEventFrame).toHaveBeenCalledWith("7");
});

test("tải ảnh nền và dán link khung gọi đúng API, xem trước đổi theo", async () => {
    eventService.uploadEventImage.mockResolvedValue({url: "https://a.test/nen-moi.png"});
    eventService.setEventImageLink.mockResolvedValue({url: "https://a.test/khung-moi.png"});
    await openEdit();
    const background = screen.getByRole("region", {name: "Ảnh nền sự kiện"});
    const file = new File(["x"], "nen.png", {type: "image/png"});
    await userEvent.upload(within(background).getByLabelText("Tải ảnh lên"), file);
    await waitFor(() => expect(within(background).getByRole("img")).toHaveAttribute("src", "https://a.test/nen-moi.png"));
    expect(eventService.uploadEventImage).toHaveBeenCalledWith("7", "background", file);

    const frame = screen.getByRole("region", {name: "Khung ảnh đại diện"});
    await userEvent.type(within(frame).getByLabelText("Link ảnh"), "https://a.test/khung-moi.png");
    await userEvent.click(within(frame).getByRole("button", {name: "Dùng link"}));
    await waitFor(() => expect(frame.querySelector("[data-avatar-frame]")).toHaveAttribute("src", "https://a.test/khung-moi.png"));
    expect(eventService.setEventImageLink).toHaveBeenCalledWith("7", "frame", "https://a.test/khung-moi.png");
});

test("không tìm thấy gói thì báo, không hiện form", async () => {
    renderForm("/dashboard/event-update/999");
    expect(await screen.findByText("Không tìm thấy gói sự kiện")).toBeInTheDocument();
    expect(screen.queryByRole("button", {name: "Lưu"})).not.toBeInTheDocument();
});
