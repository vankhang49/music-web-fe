import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {toast} from "react-toastify";
import {doSignInWithFacebook, doSignInWithGoogle} from "../../../firebase";
import ModalMenuSign from "../ModalMenuSign";

jest.mock("../../../firebase", () => ({doSignInWithGoogle: jest.fn(), doSignInWithFacebook: jest.fn()}));
jest.mock("../../../core/services/AuthenticationService", () => ({isAuthenticated: () => false}));
jest.mock("../ForgotPasswordView", () => ({ForgotPasswordView: () => null}));
jest.mock("react-router-dom", () => ({useNavigate: () => jest.fn()}), {virtual: true});
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));
jest.mock("jwt-decode", () => ({jwtDecode: jest.fn()}));

const failure = (extra, message = "Firebase: Error") => Object.assign(new Error(message), extra);

describe.each([
    ["Google", doSignInWithGoogle],
    ["Facebook", doSignInWithFacebook],
])("lỗi đăng nhập %s", (name, signIn) => {
    const clickWith = async (error) => {
        signIn.mockRejectedValue(error);
        render(<ModalMenuSign isOpen onClose={() => {}}/>);
        await userEvent.click(screen.getByRole("button", {name: new RegExp(`Đăng nhập với ${name}`)}));
        await waitFor(() => expect(signIn).toHaveBeenCalled());
    };

    test.each([
        [503, "Chưa cấu hình đăng nhập Google/Facebook"],
        [401, "Phiên đăng nhập Google/Facebook không hợp lệ"],
        [403, "Tài khoản đã bị khoá"],
        [502, "Không gọi được Google, thử lại sau"],
    ])("BE trả %i → hiện đúng một thông báo của BE", async (status, message) => {
        await clickWith(failure({response: {status, data: {message}}}));
        expect(toast.error.mock.calls).toEqual([[message]]);
    });

    test("lỗi không có response → hiện error.message", async () => {
        await clickWith(failure({}, "Network Error"));
        expect(toast.error.mock.calls).toEqual([["Network Error"]]);
    });

    test.each(["auth/popup-closed-by-user", "auth/cancelled-popup-request"])("%s → không báo lỗi", async (code) => {
        await clickWith(failure({code}));
        expect(toast.error).not.toHaveBeenCalled();
    });
});
