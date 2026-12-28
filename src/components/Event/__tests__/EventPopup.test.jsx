import React, {useState} from "react";
import {act, fireEvent, render, screen, waitFor} from "@testing-library/react";
import "@testing-library/jest-dom";
import {EventPopup} from "../EventPopup";
import {useAppearance} from "../../../core/contexts/AppearanceContext";

jest.mock("../../../core/contexts/AppearanceContext", () => ({useAppearance: jest.fn()}));

const EVENT = {eventId: 3, name: "Tết", message: "Chúc mừng năm mới", song: null};
let markSeen;
let setEventDisabled;

/** useAppearance giả nhưng có state: đổi giống context thật (lạc quan, lỗi thì hoàn tác). */
function useFake({eventActive = true, popupDue = true} = {}) {
    useAppearance.mockImplementation(function useStore() {
        const [state, setState] = useState({due: popupDue, disabled: false});
        const active = eventActive && !state.disabled;
        return {
            event: EVENT,
            eventActive: active,
            popupDue: active && state.due,
            markSeen: async (seen) => {
                markSeen(seen);
                if (seen.popup) setState((s) => ({...s, due: false}));
            },
            setEventDisabled: async (disabled) => {
                setState((s) => ({...s, disabled}));
                try {
                    await setEventDisabled(disabled);
                } catch (e) {
                    setState((s) => ({...s, disabled: !disabled}));
                    throw e;
                }
            },
        };
    });
}

beforeEach(() => {
    markSeen = jest.fn();
    setEventDisabled = jest.fn().mockResolvedValue();
});

const primary = () => screen.getByRole("button", {name: "Tuyệt"});
const turnOff = () => screen.getByRole("button", {name: "Tắt giao diện sự kiện"});

test("hiện khi đang có sự kiện và tới lượt popup: tên gói, lời chúc, dialog modal, focus nút chính", () => {
    useFake();
    render(<EventPopup/>);
    const dialog = screen.getByRole("dialog", {name: "Tết"});
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", {name: "Tết"})).toBeInTheDocument();
    expect(screen.getByText("Chúc mừng năm mới")).toBeInTheDocument();
    expect(primary()).toHaveFocus();
});

test("bấm Tuyệt → markSeen({popup:true}), đóng và trả focus về chỗ cũ", () => {
    useFake({popupDue: true});
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    render(<EventPopup/>);
    fireEvent.click(primary());
    expect(markSeen).toHaveBeenCalledTimes(1);
    expect(markSeen).toHaveBeenCalledWith({popup: true});
    expect(setEventDisabled).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    opener.remove();
});

test("Esc tính như bấm Tuyệt", () => {
    useFake();
    render(<EventPopup/>);
    fireEvent.keyDown(document.activeElement, {key: "Escape"});
    expect(markSeen).toHaveBeenCalledWith({popup: true});
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("Tắt giao diện sự kiện → setEventDisabled(true) rồi markSeen({popup:true})", async () => {
    useFake();
    render(<EventPopup/>);
    await act(async () => { fireEvent.click(turnOff()); });
    expect(setEventDisabled).toHaveBeenCalledWith(true);
    expect(markSeen).toHaveBeenCalledWith({popup: true});
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test.each([
    [{response: {data: {message: "Máy chủ bận"}}}, "Máy chủ bận"],
    [new Error("mất mạng"), "Không tắt được giao diện sự kiện. Hãy thử lại."],
])("tắt bị lỗi: popup vẫn mở và báo lỗi, không đánh dấu đã xem", async (error, message) => {
    useFake();
    let reject;
    setEventDisabled.mockImplementation(() => new Promise((_, r) => { reject = r; }));
    render(<EventPopup/>);
    fireEvent.click(turnOff());
    // Đang chờ BE (trạng thái lạc quan đã tắt): chưa đóng, không bấm lặp được, Esc không tính.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(turnOff()).toBeDisabled();
    fireEvent.keyDown(document.activeElement, {key: "Escape"});
    await act(async () => { reject(error); });
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(markSeen).not.toHaveBeenCalled();
    await waitFor(() => expect(turnOff()).toBeEnabled());
});

test.each([
    [{eventActive: false}],
    [{popupDue: false}],
])("không hiện khi %j", (options) => {
    useFake(options);
    render(<EventPopup/>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

describe("ảnh nền thu nhỏ", () => {
    const withBackground = (backgroundUrl) => useAppearance.mockReturnValue({
        event: {...EVENT, backgroundUrl}, popupDue: true, markSeen, setEventDisabled,
    });
    const thumbnail = () => screen.getByRole("dialog").querySelector("img");

    test("có backgroundUrl thì hiện ảnh trang trí", () => {
        withBackground("https://cdn/bg.jpg");
        render(<EventPopup/>);
        expect(thumbnail()).toHaveAttribute("src", "https://cdn/bg.jpg");
        expect(thumbnail()).toHaveAttribute("alt", "");
        expect(thumbnail()).toHaveClass("aspect-video", "w-full", "object-cover", "rounded-card");
    });

    test("không có backgroundUrl thì không có ảnh", () => {
        withBackground(null);
        render(<EventPopup/>);
        expect(thumbnail()).toBeNull();
    });

    test("ảnh lỗi thì ẩn, gói khác có ảnh khác vẫn hiện", () => {
        withBackground("https://cdn/hong.jpg");
        const {rerender} = render(<EventPopup/>);
        fireEvent.error(thumbnail());
        expect(thumbnail()).toBeNull();
        withBackground("https://cdn/moi.jpg");
        rerender(<EventPopup/>);
        expect(thumbnail()).toHaveAttribute("src", "https://cdn/moi.jpg");
    });
});
