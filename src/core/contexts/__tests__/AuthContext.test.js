import {act, render, renderHook, waitFor} from "@testing-library/react";
import {getProfile} from "../../services/AuthenticationService";
import {AuthProvider, useAuth} from "../AuthContext";
import {__resetAuthForTests, getAuthState} from "../../auth/authStore";

jest.mock("../../services/AuthenticationService", () => ({getProfile: jest.fn()}));

const PROFILE = {
    statusCode: 200, userId: 7, fullName: "Người A", avatar: "a.png", email: "a@example.test",
    roles: ["ROLE_ADMIN"], message: "ok",
};
const USER = {userId: 7, fullName: "Người A", avatar: "a.png", email: "a@example.test", roles: ["ROLE_ADMIN"]};
const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), {isAxiosError: true, response: {status, data: {}}});
const wrapper = ({children}) => <AuthProvider>{children}</AuthProvider>;
const mount = () => renderHook(() => useAuth(), {wrapper});

let consoleError;
// Bỏ qua cảnh báo của React/testing-library ("Warning: ..."), chỉ đếm lỗi do app ghi.
const appErrors = () => consoleError.mock.calls.filter(([first]) => !(typeof first === "string" && first.startsWith("Warning:")));
beforeEach(() => {
    __resetAuthForTests();
    localStorage.clear();
    getProfile.mockReset();
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => consoleError.mockRestore());

test("loading → authenticated: gọi get-profile một lần, chỉ giữ các trường cần thiết", async () => {
    getProfile.mockResolvedValue({...PROFILE, token: "không-được-giữ"});
    const {result} = mount();
    expect(result.current.status).toBe("loading");
    expect(result.current.user).toBeNull();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.user).toStrictEqual(USER);
    expect(getProfile).toHaveBeenCalledTimes(1);
    expect(appErrors()).toEqual([]);
});

test.each([401, 403])("loading → guest khi get-profile trả %i, không ghi lỗi", async (status) => {
    getProfile.mockRejectedValue(httpError(status));
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("guest"));
    expect(result.current.user).toBeNull();
    expect(appErrors()).toEqual([]);
});

test.each([
    ["lỗi mạng", Object.assign(new Error("Network Error"), {isAxiosError: true, code: "ERR_NETWORK"})],
    ["5xx", httpError(500)],
    ["503", httpError(503)],
])("loading → error khi %s (không coi là khách), có console.error", async (_, error) => {
    getProfile.mockRejectedValue(error);
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.user).toBeNull();
    expect(appErrors().length).toBeGreaterThan(0);
});

test("error → refresh() (Thử lại): đang chạy thì loading, BE trả 200 thì authenticated", async () => {
    getProfile.mockRejectedValueOnce(httpError(500));
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("error"));
    let resolve;
    getProfile.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    let pending;
    act(() => { pending = result.current.refresh(); });
    expect(result.current.status).toBe("loading");
    await act(async () => { resolve(PROFILE); await pending; });
    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toStrictEqual(USER);
});

test("error → refresh() mà BE trả 401 → guest", async () => {
    getProfile.mockRejectedValueOnce(httpError(502)).mockRejectedValueOnce(httpError(401));
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("error"));
    await act(async () => { await result.current.refresh(); });
    expect(result.current.status).toBe("guest");
});

test("refresh() khi đang là khách không chuyển sang loading (giao diện không nháy)", async () => {
    getProfile.mockRejectedValueOnce(httpError(401));
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("guest"));
    getProfile.mockReturnValueOnce(new Promise(() => {}));
    act(() => { result.current.refresh(); });
    expect(result.current.status).toBe("guest");
});

test("200 nhưng không có userId → guest", async () => {
    getProfile.mockResolvedValue([]);
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("guest"));
});

test("clear() đưa về guest và bỏ user", async () => {
    getProfile.mockResolvedValue(PROFILE);
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    act(() => result.current.clear());
    expect(result.current.status).toBe("guest");
    expect(result.current.user).toBeNull();
    expect(getAuthState()).toStrictEqual({status: "guest", user: null});
});

test("clear() khi get-profile đang chạy: phản hồi đến sau không đăng nhập lại", async () => {
    let resolve;
    getProfile.mockReturnValue(new Promise((r) => { resolve = r; }));
    const {result} = mount();
    act(() => result.current.clear());
    await act(async () => resolve(PROFILE));
    expect(result.current.status).toBe("guest");
});

test("setUser(patch) cập nhật tên/ảnh trong bộ nhớ, không gọi BE", async () => {
    getProfile.mockResolvedValue(PROFILE);
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    act(() => result.current.setUser({fullName: "Tên mới", avatar: "b.png"}));
    expect(result.current.user).toStrictEqual({...USER, fullName: "Tên mới", avatar: "b.png"});
    expect(getProfile).toHaveBeenCalledTimes(1);
});

test("refresh() sau khi đăng nhập: guest → authenticated, trả về trạng thái mới", async () => {
    getProfile.mockRejectedValueOnce(httpError(401)).mockResolvedValueOnce(PROFILE);
    const {result} = mount();
    await waitFor(() => expect(result.current.status).toBe("guest"));
    let state;
    await act(async () => { state = await result.current.refresh(); });
    expect(state.status).toBe("authenticated");
    expect(result.current.user).toStrictEqual(USER);
    expect(getProfile).toHaveBeenCalledTimes(2);
});

test("khởi động xoá khoá localStorage.user cũ (có thể chứa JWT), giữ các khoá khác", async () => {
    localStorage.setItem("user", JSON.stringify({userId: 1, token: "eyJ.cũ.x"}));
    localStorage.setItem("appTheme", "theme_2");
    getProfile.mockRejectedValue(httpError(401));
    render(<AuthProvider><span/></AuthProvider>);
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("appTheme")).toBe("theme_2");
    await waitFor(() => expect(getAuthState().status).toBe("guest"));
});

test("mỗi lần tải trang chỉ gọi get-profile một lần dù provider mount lại", async () => {
    getProfile.mockResolvedValue(PROFILE);
    const first = render(<AuthProvider><span/></AuthProvider>);
    first.unmount();
    render(<AuthProvider><span/></AuthProvider>);
    await waitFor(() => expect(getAuthState().status).toBe("authenticated"));
    expect(getProfile).toHaveBeenCalledTimes(1);
});

test("không ghi gì vào localStorage/sessionStorage khi đăng nhập", async () => {
    getProfile.mockResolvedValue(PROFILE);
    mount();
    await waitFor(() => expect(getAuthState().status).toBe("authenticated"));
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
});
