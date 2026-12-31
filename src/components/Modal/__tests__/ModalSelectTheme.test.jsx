import React from "react";
import {render, screen, fireEvent} from "@testing-library/react";
import {MemoryRouter, Routes, Route} from "react-router-dom";
import {ModalSelectTheme} from "../ModalSelectTheme";
import {useAuth} from "../../../core/contexts/AuthContext";

jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("../../../ui", () => ({
    Modal: ({open, title, children}) => (open ? <div role="dialog" aria-label={title}>{children}</div> : null),
    ThemePicker: () => <div>picker</div>,
    Button: ({children, ...props}) => <button type="button" {...props}>{children}</button>,
}));

const renderModal = (onClose = jest.fn()) => {
    render(
        <MemoryRouter initialEntries={["/"]}>
            <Routes>
                <Route path="/" element={<ModalSelectTheme isOpen onClose={onClose}/>}/>
                <Route path="/me/appearance" element={<p>trang giao diện</p>}/>
            </Routes>
        </MemoryRouter>
    );
    return onClose;
};

test("đã đăng nhập: có lối vào trang Giao diện của tôi, bấm thì đóng modal và chuyển trang", () => {
    useAuth.mockReturnValue({status: "authenticated", user: {userId: 1}});
    const onClose = renderModal();
    fireEvent.click(screen.getByRole("button", {name: "Ảnh đại diện và ảnh nền của tôi"}));
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByText("trang giao diện")).toBeTruthy();
});

test("khách: không có nút, chỉ có lời nhắc đăng nhập", () => {
    useAuth.mockReturnValue({status: "guest", user: null});
    renderModal();
    expect(screen.queryByRole("button", {name: "Ảnh đại diện và ảnh nền của tôi"})).toBeNull();
    expect(screen.getByText("Đăng nhập để đặt ảnh đại diện và ảnh nền riêng.")).toBeTruthy();
});
