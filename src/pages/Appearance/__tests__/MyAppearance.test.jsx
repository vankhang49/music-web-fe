import React from "react";
import "@testing-library/jest-dom";
import {fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import * as service from "../../../core/services/AppearanceService";
import {__resetAuthForTests, getAuthState, setAuthenticated, setGuest} from "../../../core/auth/authStore";
import {ThemeProvider} from "../../../ui/theme/ThemeProvider";
import {AppearanceProvider} from "../../../core/contexts/AppearanceContext";
import PrivateRoute from "../../../utils/PrivateRoute";
import MyAppearance from "../MyAppearance";

jest.mock("../../../core/services/AuthenticationService", () => ({getProfile: jest.fn()}));
jest.mock("../../../core/services/AppearanceService", () => ({
    getMyAppearance: jest.fn(),
    saveMyAppearance: jest.fn(),
    setEventDisabled: jest.fn(),
    markEventSeen: jest.fn(),
    getActiveEvent: jest.fn(),
    uploadImage: jest.fn(),
    setImageLink: jest.fn(),
    removeImage: jest.fn(),
}));

const MB = 1024 * 1024;
const account = (patch) => ({
    avatarUrl: "https://x/old-avatar.jpg", backgroundUrl: null, theme: "default", mode: null,
    eventsEnabled: true, saved: true, event: null, ...patch,
});
const EVENT = {
    eventId: 3, name: "Tết", backgroundUrl: null, frameUrl: null, disabled: true, popupDue: false, songDue: false,
};
const file = (size, name = "a.png") => {
    const f = new File(["x"], name, {type: "image/png"});
    Object.defineProperty(f, "size", {value: size});
    return f;
};
const httpError = (status, message) => Object.assign(new Error("http"), {response: {status, data: {message}}});

const mount = () => render(
    <ThemeProvider>
        <AppearanceProvider>
            <MemoryRouter initialEntries={["/me/appearance"]}>
                <Routes>
                    <Route path="/me/appearance" element={<PrivateRoute element={<MyAppearance/>}/>}/>
                    <Route path="/login" element={<p>Trang đăng nhập</p>}/>
                </Routes>
            </MemoryRouter>
        </AppearanceProvider>
    </ThemeProvider>
);
const login = () => setAuthenticated({userId: 7, fullName: "A", avatar: "https://x/old-avatar.jpg", email: null, roles: []});
const upload = (input, f) => fireEvent.change(input, {target: {files: [f]}});
const type = (input, value) => fireEvent.change(input, {target: {value}});
const region = async (name) => within(await screen.findByRole("region", {name}));
const avatar = () => region("Ảnh đại diện");
const background = () => region("Ảnh nền");

beforeEach(() => {
    __resetAuthForTests();
    localStorage.clear();
    service.getMyAppearance.mockResolvedValue(account());
    service.saveMyAppearance.mockResolvedValue(account());
    service.setEventDisabled.mockResolvedValue();
    service.getActiveEvent.mockResolvedValue(null);
    service.uploadImage.mockResolvedValue({url: "https://x/new.png"});
    service.setImageLink.mockImplementation(async (kind, url) => ({url}));
    service.removeImage.mockResolvedValue();
});

test("khách mở trang thì sang /login", async () => {
    setGuest();
    mount();
    expect(await screen.findByText("Trang đăng nhập")).toBeInTheDocument();
});

test("chọn file PNG cho ảnh đại diện: tải lên, xem trước và phiên đăng nhập đổi sang url mới", async () => {
    login();
    mount();
    const a = await avatar();
    expect(a.getByRole("img", {name: "Xem trước Ảnh đại diện"})).toHaveAttribute("src", "https://x/old-avatar.jpg");
    const input = a.getByLabelText("Tải ảnh lên");
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    const f = file(1000);
    upload(input, f);
    expect(service.uploadImage).toHaveBeenCalledWith("avatar", f);
    await waitFor(() => expect(a.getByRole("img", {name: "Xem trước Ảnh đại diện"})).toHaveAttribute("src", "https://x/new.png"));
    expect(getAuthState().user.avatar).toBe("https://x/new.png");
});

test.each([
    ["Ảnh đại diện", 2],
    ["Ảnh nền", 5],
])("%s lớn hơn %i MB: báo lỗi trên FE, không gọi API", async (label, limit) => {
    login();
    mount();
    const r = await region(label);
    upload(r.getByLabelText("Tải ảnh lên"), file(limit * MB + 1));
    expect(r.getByRole("alert")).toHaveTextContent(`Ảnh quá lớn (tối đa ${limit} MB)`);
    expect(service.uploadImage).not.toHaveBeenCalled();
});

test("ảnh nền đúng 5 MB: tải lên và xem trước đổi", async () => {
    login();
    mount();
    const b = await background();
    upload(b.getByLabelText("Tải ảnh lên"), file(5 * MB));
    expect(service.uploadImage).toHaveBeenCalledWith("background", expect.anything());
    expect(await b.findByRole("img", {name: "Xem trước Ảnh nền"})).toHaveAttribute("src", "https://x/new.png");
});

test.each([
    "http://x/a.jpg",
    `https://x/${"a".repeat(500)}`,
])("link không hợp lệ: báo lỗi, không gọi API (%#)", async (url) => {
    login();
    mount();
    const b = await background();
    type(b.getByLabelText("Link ảnh"), url);
    fireEvent.click(b.getByRole("button", {name: "Dùng link"}));
    expect(b.getByRole("alert")).toHaveTextContent("Link ảnh phải bắt đầu bằng https:// và dài tối đa 500 ký tự");
    expect(service.setImageLink).not.toHaveBeenCalled();
});

test("dán link https: gọi setImageLink, xem trước đổi, ô link được xoá", async () => {
    login();
    mount();
    const b = await background();
    type(b.getByLabelText("Link ảnh"), "https://x/bg.jpg");
    fireEvent.click(b.getByRole("button", {name: "Dùng link"}));
    expect(service.setImageLink).toHaveBeenCalledWith("background", "https://x/bg.jpg");
    expect(await b.findByRole("img", {name: "Xem trước Ảnh nền"})).toHaveAttribute("src", "https://x/bg.jpg");
    expect(b.getByLabelText("Link ảnh")).toHaveValue("");
});

test("lỗi 503: hiện message của server", async () => {
    const message = "Chưa cấu hình nơi lưu ảnh, hãy dán link ảnh";
    service.uploadImage.mockRejectedValue(httpError(503, message));
    login();
    mount();
    const a = await avatar();
    upload(a.getByLabelText("Tải ảnh lên"), file(1000));
    expect(await a.findByRole("alert")).toHaveTextContent(message);
});

test("lỗi không có message: hiện câu dự phòng", async () => {
    service.removeImage.mockRejectedValue(new Error("Network Error"));
    login();
    mount();
    const a = await avatar();
    fireEvent.click(a.getByRole("button", {name: "Gỡ ảnh"}));
    expect(await a.findByRole("alert")).toHaveTextContent("Không đổi được ảnh, vui lòng thử lại");
});

test("gỡ ảnh đại diện: gọi removeImage, hết xem trước, phiên đăng nhập bỏ avatar", async () => {
    login();
    mount();
    const a = await avatar();
    fireEvent.click(a.getByRole("button", {name: "Gỡ ảnh"}));
    expect(service.removeImage).toHaveBeenCalledWith("avatar");
    await waitFor(() => expect(a.queryByRole("img", {name: "Xem trước Ảnh đại diện"})).not.toBeInTheDocument());
    expect(a.queryByRole("button", {name: "Gỡ ảnh"})).not.toBeInTheDocument();
    expect(getAuthState().user.avatar).toBeNull();
});

test("gỡ ảnh nền: gọi removeImage và hết xem trước", async () => {
    service.getMyAppearance.mockResolvedValue(account({backgroundUrl: "https://x/mine.jpg"}));
    login();
    mount();
    const b = await background();
    fireEvent.click(b.getByRole("button", {name: "Gỡ ảnh"}));
    expect(service.removeImage).toHaveBeenCalledWith("background");
    await waitFor(() => expect(b.queryByRole("img", {name: "Xem trước Ảnh nền"})).not.toBeInTheDocument());
});

test("ảnh đại diện có khung sự kiện: khung không nằm trong phần tử overflow-hidden", async () => {
    service.getMyAppearance.mockResolvedValue(account({event: {...EVENT, disabled: false, frameUrl: "https://x/frame.png"}}));
    login();
    mount();
    await avatar();
    const frame = document.querySelector("[data-avatar-frame]");
    expect(frame).toHaveAttribute("src", "https://x/frame.png");
    expect(frame.closest(".overflow-hidden")).toBeNull();
});

test("công tắc giao diện sự kiện: lưu eventsEnabled=false", async () => {
    login();
    mount();
    const toggle = await screen.findByRole("switch", {name: "Hiện giao diện sự kiện"});
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(service.saveMyAppearance).toHaveBeenCalledWith({theme: null, mode: null, eventsEnabled: false});
    expect(screen.queryByRole("button", {name: "Bật lại"})).not.toBeInTheDocument();
});

test("lưu công tắc lỗi: công tắc trở lại và báo lỗi", async () => {
    service.saveMyAppearance.mockRejectedValue(httpError(500, "Lỗi máy chủ"));
    login();
    mount();
    const toggle = await screen.findByRole("switch", {name: "Hiện giao diện sự kiện"});
    fireEvent.click(toggle);
    expect(await screen.findByRole("alert")).toHaveTextContent("Lỗi máy chủ");
    expect(toggle).toBeChecked();
});

test("gói hiện tại đang tắt: bấm Bật lại", async () => {
    service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
    login();
    mount();
    fireEvent.click(await screen.findByRole("button", {name: "Bật lại"}));
    expect(service.setEventDisabled).toHaveBeenCalledWith(3, false);
    await waitFor(() => expect(screen.queryByRole("button", {name: "Bật lại"})).not.toBeInTheDocument());
});

test("không tải được giao diện: báo lỗi và cho thử lại", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    service.getMyAppearance.mockRejectedValueOnce(new Error("500"));
    login();
    mount();
    fireEvent.click(await screen.findByRole("button", {name: "Thử lại"}));
    expect(await screen.findByRole("region", {name: "Ảnh đại diện"})).toBeInTheDocument();
    console.error.mockRestore();
});

test.each([
    [httpError(500, "Lỗi máy chủ"), "Lỗi máy chủ"],
    [new Error("Network Error"), "Không bật lại được giao diện sự kiện, vui lòng thử lại"],
])("Bật lại lỗi: hiện câu báo, nút vẫn còn (%#)", async (error, message) => {
    service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
    service.setEventDisabled.mockRejectedValue(error);
    login();
    mount();
    fireEvent.click(await screen.findByRole("button", {name: "Bật lại"}));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", {name: "Bật lại"})).toBeInTheDocument();
});
