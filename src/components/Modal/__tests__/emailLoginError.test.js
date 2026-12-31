import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {toast} from "react-toastify";
import axios from "axios";
import ModalMenuSign from "../ModalMenuSign";

jest.mock("axios", () => ({__esModule: true, default: {post: jest.fn(), defaults: {}}}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {}}));
jest.mock("../../../firebase", () => ({}));
jest.mock("../ForgotPasswordView", () => ({ForgotPasswordView: () => null}));
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({useNavigate: () => mockNavigate}), {virtual: true});
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));
const mockRefresh = jest.fn();
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: () => ({status: "guest", user: null, refresh: mockRefresh})}));

beforeEach(() => {
    localStorage.clear();
    mockRefresh.mockReset();
    mockRefresh.mockResolvedValue({status: "authenticated", user: {userId: 7}});
});

const submitEmailLogin = async () => {
    await userEvent.click(screen.getByRole("button", {name: /Sử dụng email/}));
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Mật khẩu"), "secret");
    await userEvent.click(screen.getByRole("button", {name: "Đăng nhập"}));
};

test.each([
    ["sai mật khẩu (401)", {status: 401, data: {message: "Email hoặc mật khẩu không đúng"}}, "Email hoặc mật khẩu không đúng"],
    ["tài khoản bị khoá (403)", {status: 403, data: {message: "Tài khoản đã bị khoá"}}, "Tài khoản đã bị khoá"],
    ["mất mạng", undefined, "Lỗi mạng, vui lòng thử lại"],
])("đăng nhập email %s → một thông báo, không lưu user", async (_, response, message) => {
    axios.post.mockRejectedValue(Object.assign(new Error("Request failed"), {isAxiosError: true, response}));
    const onClose = jest.fn();
    render(<ModalMenuSign isOpen onClose={onClose}/>);
    await userEvent.click(screen.getByRole("button", {name: /Sử dụng email/}));
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Mật khẩu"), "secret");
    await userEvent.click(screen.getByRole("button", {name: "Đăng nhập"}));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    // Chờ hết chuỗi xử lý bất đồng bộ rồi mới đếm số thông báo.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(toast.error.mock.calls).toEqual([[message]]);
    expect(localStorage.getItem("user")).toBeNull();
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
});

test("đăng nhập email thành công (body không còn token) → refresh() lấy hồ sơ, không lưu gì vào localStorage", async () => {
    axios.post.mockResolvedValue({data: {statusCode: 200, message: "ok", fullName: "A", avatar: null, userId: 7}});
    jest.spyOn(console, "log").mockImplementation(() => {});
    const onClose = jest.fn();
    render(<ModalMenuSign isOpen onClose={onClose}/>);
    await submitEmailLogin();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!"));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
});

test("đóng hộp thoại và báo thành công chỉ sau khi refresh() xong", async () => {
    let finish;
    mockRefresh.mockReturnValue(new Promise((r) => { finish = r; }));
    axios.post.mockResolvedValue({data: {statusCode: 200, userId: 7}});
    jest.spyOn(console, "log").mockImplementation(() => {});
    const onClose = jest.fn();
    render(<ModalMenuSign isOpen onClose={onClose}/>);
    await submitEmailLogin();
    await waitFor(() => expect(mockRefresh).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    finish({status: "authenticated", user: {userId: 7}});
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

test.each([
    ["thiếu userId", {statusCode: 200}],
    ["statusCode khác 200", {statusCode: 500, userId: 7}],
])("phản hồi đăng nhập %s → báo thất bại, không gọi refresh()", async (_, data) => {
    axios.post.mockResolvedValue({data});
    jest.spyOn(console, "log").mockImplementation(() => {});
    const onClose = jest.fn();
    render(<ModalMenuSign isOpen onClose={onClose}/>);
    await submitEmailLogin();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Đăng nhập thất bại"));
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
});

const COOKIE_MESSAGE = "Đăng nhập thành công nhưng trình duyệt không lưu được phiên, hãy kiểm tra chặn cookie";
const PROFILE_MESSAGE = "Không tải được thông tin tài khoản, vui lòng thử lại";

test.each([
    ["get-profile 401 (cookie bị chặn)", "guest", COOKIE_MESSAGE],
    ["get-profile 5xx/mạng", "error", PROFILE_MESSAGE],
])("đăng nhập 200 nhưng %s → thông báo riêng, không đóng hộp thoại", async (_, status, message) => {
    mockRefresh.mockResolvedValue({status, user: null});
    axios.post.mockResolvedValue({data: {statusCode: 200, userId: 7}});
    const onClose = jest.fn();
    render(<ModalMenuSign isOpen onClose={onClose}/>);
    await submitEmailLogin();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(toast.error.mock.calls).toEqual([[message]]);
    expect(toast.success).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
});

test("không ghi phản hồi đăng nhập ra console", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    axios.post.mockResolvedValue({data: {statusCode: 200, userId: 7, fullName: "A"}});
    render(<ModalMenuSign isOpen onClose={jest.fn()}/>);
    await submitEmailLogin();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(log).not.toHaveBeenCalled();
});

describe("ở trang /login", () => {
    beforeEach(() => window.history.pushState({}, "", "/login"));
    afterEach(() => window.history.pushState({}, "", "/"));

    test("đăng nhập thành công: hộp thoại không tự navigate (LoginPage đã chuyển trang theo trạng thái)", async () => {
        mockNavigate.mockClear();
        axios.post.mockResolvedValue({data: {statusCode: 200, userId: 7}});
        render(<ModalMenuSign isOpen/>);
        await submitEmailLogin();
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!"));
        expect(mockNavigate).not.toHaveBeenCalled();
        expect(toast.error).not.toHaveBeenCalled();
    });
});
