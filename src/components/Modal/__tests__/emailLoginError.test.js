import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {toast} from "react-toastify";
import axios from "axios";
import ModalMenuSign from "../ModalMenuSign";

jest.mock("axios", () => ({__esModule: true, default: {post: jest.fn(), defaults: {}}}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {}}));
jest.mock("../../../firebase", () => ({}));
jest.mock("../ForgotPasswordView", () => ({ForgotPasswordView: () => null}));
jest.mock("react-router-dom", () => ({useNavigate: () => jest.fn()}), {virtual: true});
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));
jest.mock("jwt-decode", () => ({jwtDecode: jest.fn()}));

beforeEach(() => localStorage.clear());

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
    expect(toast.success).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
});
