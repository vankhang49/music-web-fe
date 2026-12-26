import {act, fireEvent, render, screen} from "@testing-library/react";
import {getProfile} from "../../core/services/AuthenticationService";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import PrivateRoute from "../PrivateRoute";
import {__resetAuthForTests, clearAuth, getAuthState, setAuthenticated, setAuthError} from "../../core/auth/authStore";

// Không gọi mạng: trạng thái đăng nhập được đặt thẳng vào bộ nhớ trong từng test.
jest.mock("../../core/services/AuthenticationService", () => ({getProfile: jest.fn(() => new Promise(() => {}))}));

const renderAt = () => render(
    <MemoryRouter initialEntries={["/library"]}>
        <Routes>
            <Route path="/library" element={<PrivateRoute element={<p>Thư viện riêng</p>}/>}/>
            <Route path="/login" element={<p>Trang đăng nhập</p>}/>
        </Routes>
    </MemoryRouter>
);

beforeEach(() => __resetAuthForTests());

test("đang tải (F5) → chờ, không đẩy về /login; tải xong là user → hiện trang", () => {
    renderAt();
    expect(screen.queryByText("Trang đăng nhập")).toBeNull();
    expect(screen.queryByText("Thư viện riêng")).toBeNull();
    act(() => setAuthenticated({userId: 1, fullName: "A", avatar: null, email: null, roles: []}));
    expect(screen.getByText("Thư viện riêng")).toBeTruthy();
});

test("khách → /login", () => {
    clearAuth();
    renderAt();
    expect(screen.getByText("Trang đăng nhập")).toBeTruthy();
});

test("không dựa vào localStorage.user cũ", () => {
    localStorage.setItem("user", JSON.stringify({userId: 1}));
    clearAuth();
    renderAt();
    expect(screen.getByText("Trang đăng nhập")).toBeTruthy();
    localStorage.clear();
});

test("không kiểm tra được đăng nhập → báo lỗi + Thử lại, không chuyển /login; Thử lại thành công → hiện trang", async () => {
    setAuthError();
    let resolve;
    getProfile.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderAt();
    expect(screen.getByRole("alert").textContent).toContain("Không kiểm tra được đăng nhập");
    expect(screen.queryByText("Trang đăng nhập")).toBeNull();
    fireEvent.click(screen.getByRole("button", {name: "Thử lại"}));
    expect(getProfile).toHaveBeenCalledTimes(1);
    expect(getAuthState().status).toBe("loading");
    expect(screen.queryByRole("alert")).toBeNull();
    await act(async () => resolve({userId: 1, fullName: "A", roles: []}));
    expect(screen.getByText("Thư viện riêng")).toBeTruthy();
});
