import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {toast} from "react-toastify";
import {doSignInWithFacebook, doSignInWithGoogle} from "../../../firebase";
import ModalMenuSign from "../ModalMenuSign";

jest.mock("../../../firebase", () => ({doSignInWithGoogle: jest.fn(), doSignInWithFacebook: jest.fn()}));
jest.mock("../../../core/services/AuthenticationService", () => ({}));
const mockRefresh = jest.fn();
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: () => ({status: "guest", user: null, refresh: mockRefresh})}));
jest.mock("../ForgotPasswordView", () => ({ForgotPasswordView: () => null}));
jest.mock("react-router-dom", () => ({useNavigate: () => jest.fn()}), {virtual: true});
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));

const failure = (extra, message = "Firebase: Error") => Object.assign(new Error(message), extra);

describe.each([
    ["Google", doSignInWithGoogle],
    ["Facebook", doSignInWithFacebook],
])("lỗi đăng nhập %s", (name, signIn) => {
    let consoleError;
    beforeEach(() => {
        localStorage.clear();
        mockRefresh.mockReset();
        mockRefresh.mockResolvedValue({status: "authenticated", user: {userId: 7}});
        consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => consoleError.mockRestore());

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

    const BLOCKED = "Trình duyệt đã chặn cửa sổ đăng nhập, hãy cho phép popup rồi thử lại";
    const NETWORK = "Lỗi mạng, vui lòng thử lại";

    test.each([
        ["popup bị chặn", {code: "auth/popup-blocked"}, BLOCKED],
        ["Firebase mất mạng", {code: "auth/network-request-failed"}, NETWORK],
        ["axios không có response", {isAxiosError: true, code: "ERR_NETWORK"}, NETWORK],
        ["email đã dùng phương thức khác", {code: "auth/account-exists-with-different-credential"},
            "Email này đã đăng ký bằng phương thức khác"],
    ])("%s → thông báo tiếng Việt", async (_, extra, message) => {
        await clickWith(failure(extra, "Network Error"));
        expect(toast.error.mock.calls).toEqual([[message]]);
        expect(consoleError).not.toHaveBeenCalledWith(expect.any(Error));
    });

    test.each([
        ["domain chưa được cấp phép", {code: "auth/unauthorized-domain"}],
        ["BE lỗi không kèm message", {isAxiosError: true, response: {status: 500, data: ""}}],
    ])("%s → thông báo chung, ghi console để chẩn đoán", async (_, extra) => {
        const error = failure(extra);
        await clickWith(error);
        expect(toast.error.mock.calls).toEqual([["Đăng nhập thất bại, thử lại sau"]]);
        expect(consoleError).toHaveBeenCalledWith(error);
    });

    test.each(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"])(
        "%s → không báo lỗi", async (code) => {
            await clickWith(failure({code}));
            expect(toast.error).not.toHaveBeenCalled();
        });

    test.each([
        ["guest", "Đăng nhập thành công nhưng trình duyệt không lưu được phiên, hãy kiểm tra chặn cookie"],
        ["error", "Không tải được thông tin tài khoản, vui lòng thử lại"],
    ])("BE trả 200 nhưng refresh() ra %s → thông báo riêng, không console.error", async (status, message) => {
        mockRefresh.mockResolvedValue({status, user: null});
        signIn.mockResolvedValue({data: {statusCode: 200, userId: 7, message: "ok"}});
        const onClose = jest.fn();
        render(<ModalMenuSign isOpen onClose={onClose}/>);
        await userEvent.click(screen.getByRole("button", {name: new RegExp(`Đăng nhập với ${name}`)}));
        await waitFor(() => expect(toast.error).toHaveBeenCalled());
        expect(toast.error.mock.calls).toEqual([[message]]);
        expect(toast.success).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(consoleError).not.toHaveBeenCalledWith(expect.any(Error));
    });

    test("thành công → refresh() lấy hồ sơ, không lưu gì vào localStorage, đóng hộp thoại, báo thành công", async () => {
        const data = {statusCode: 200, fullName: "A", avatar: null, userId: 7, message: "Đăng nhập thành công"};
        signIn.mockResolvedValue({data});
        const onClose = jest.fn();
        render(<ModalMenuSign isOpen onClose={onClose}/>);
        await userEvent.click(screen.getByRole("button", {name: new RegExp(`Đăng nhập với ${name}`)}));
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công"));
        expect(mockRefresh).toHaveBeenCalledTimes(1);
        expect(localStorage.length).toBe(0);
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
