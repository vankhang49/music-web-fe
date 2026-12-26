import {render} from "@testing-library/react";
import {MemoryRouter, Route, Routes, useLocation} from "react-router-dom";
import {toast} from "react-toastify";
import LoginPage from "../LoginPage";

jest.mock("../../../components/Modal/ModalMenuSign", () => ({__esModule: true, default: () => <p>hộp đăng nhập</p>}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: () => ({status: "guest", user: null})}));
jest.mock("../../../utils/axiosClient", () => ({SESSION_EXPIRED_REASON: "expired", SESSION_EXPIRED_MESSAGE: "Phiên đăng nhập đã hết, vui lòng đăng nhập lại"}));
jest.mock("react-toastify", () => ({toast: {warning: jest.fn()}}));

let current;
const Probe = () => {
    current = useLocation();
    return null;
};
const renderAt = (url) => render(
    <MemoryRouter initialEntries={[url]}>
        <Routes><Route path="/login" element={<><LoginPage/><Probe/></>}/></Routes>
    </MemoryRouter>
);

test("bị chuyển tới vì hết phiên (?reason=expired) → báo 'Phiên đăng nhập đã hết' một lần, bỏ tham số khỏi URL", () => {
    renderAt("/login?reason=expired");
    expect(toast.warning).toHaveBeenCalledTimes(1);
    expect(toast.warning).toHaveBeenCalledWith("Phiên đăng nhập đã hết, vui lòng đăng nhập lại", {toastId: "session-expired"});
    expect(current.search).toBe("");
});

test("vào /login bình thường → không báo gì", () => {
    renderAt("/login");
    expect(toast.warning).not.toHaveBeenCalled();
});
