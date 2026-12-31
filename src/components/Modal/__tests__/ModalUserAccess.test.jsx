import React from "react";
import "@testing-library/jest-dom";
import {fireEvent, render, screen} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {__resetAuthForTests, setAuthenticated, setGuest} from "../../../core/auth/authStore";
import {ModalUserAccess} from "../ModalUserAccess";

jest.mock("../../../core/services/AuthenticationService", () => ({getProfile: jest.fn(), logout: jest.fn()}));
jest.mock("../ModalMenuSign", () => () => null);

const mount = (onClose) => render(
    <MemoryRouter>
        <Routes>
            <Route path="/" element={<ModalUserAccess isOpen onClose={onClose}/>}/>
            <Route path="/me/appearance" element={<p>Trang giao diện</p>}/>
        </Routes>
    </MemoryRouter>
);

beforeEach(() => __resetAuthForTests());

test("đã đăng nhập: mục Giao diện của tôi đóng modal và sang trang", () => {
    setAuthenticated({userId: 1, fullName: "A", avatar: null, email: null, roles: []});
    const onClose = jest.fn();
    mount(onClose);
    fireEvent.click(screen.getByRole("button", {name: "Giao diện của tôi"}));
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByText("Trang giao diện")).toBeInTheDocument();
});

test("khách: không có mục Giao diện của tôi", () => {
    setGuest();
    mount(jest.fn());
    expect(screen.queryByRole("button", {name: "Giao diện của tôi"})).not.toBeInTheDocument();
});
