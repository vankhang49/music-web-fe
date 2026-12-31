import React from "react";
import {act, render, renderHook, waitFor} from "@testing-library/react";
import * as service from "../../services/AppearanceService";
import {__resetAuthForTests, getAuthState, setAuthenticated, setGuest} from "../../auth/authStore";
import {ThemeProvider, useTheme} from "../../../ui/theme/ThemeProvider";
import {AppearanceProvider, useAppearance} from "../AppearanceContext";
import {AppBackground} from "../../../ui/shell/AppBackground";

jest.mock("../../services/AuthenticationService", () => ({getProfile: jest.fn()}));
jest.mock("../../services/AppearanceService", () => ({
    getMyAppearance: jest.fn(),
    saveMyAppearance: jest.fn(),
    setEventDisabled: jest.fn(),
    markEventSeen: jest.fn(),
    getActiveEvent: jest.fn(),
}));

const EVENT = {
    eventId: 3, name: "Tết", message: "Chúc mừng", backgroundUrl: "https://x/event.jpg",
    frameUrl: "https://x/frame.png", song: null, disabled: false, popupDue: true, songDue: true,
};
const PUBLIC_EVENT = {...EVENT, disabled: null, popupDue: null, songDue: null};
const account = (patch) => ({
    avatarUrl: null, backgroundUrl: "https://x/mine.jpg", theme: "default", mode: null,
    eventsEnabled: true, saved: true, event: null, ...patch,
});
const login = (userId = 7) => setAuthenticated({userId, fullName: "A", avatar: "a.png", email: null, roles: []});

const wrapper = ({children}) => <ThemeProvider><AppearanceProvider>{children}</AppearanceProvider></ThemeProvider>;
const mount = () => renderHook(() => ({a: useAppearance(), t: useTheme()}), {wrapper});
const ready = (result) => waitFor(() => expect(result.current.a.status).toBe("ready"));
const tick = (ms) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
    __resetAuthForTests();
    localStorage.clear();
    service.getMyAppearance.mockResolvedValue(account());
    service.saveMyAppearance.mockImplementation(async (body) => account({
        theme: body.theme || "default", mode: body.mode, saved: true,
    }));
    service.setEventDisabled.mockResolvedValue();
    service.markEventSeen.mockResolvedValue();
    service.getActiveEvent.mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());

test("đang hỏi đăng nhập: loading, chưa gọi gì", () => {
    const {result} = mount();
    expect(result.current.a.status).toBe("loading");
    expect(service.getMyAppearance).not.toHaveBeenCalled();
    expect(service.getActiveEvent).not.toHaveBeenCalled();
});

test("saved=false: lưu theme đang có lên tài khoản; chưa tự chọn mode thì gửi null", async () => {
    localStorage.setItem("appTheme", "theme_3");
    service.getMyAppearance.mockResolvedValue(account({saved: false}));
    login();
    const {result} = mount();
    await ready(result);
    expect(service.saveMyAppearance).toHaveBeenCalledTimes(1);
    expect(service.saveMyAppearance).toHaveBeenCalledWith({theme: "theme_3", mode: null, eventsEnabled: null});
    expect(result.current.t.theme).toBe("theme_3");
});

test("saved=false mà đã chọn mode: gửi mode đó", async () => {
    localStorage.setItem("appMode", "dark");
    service.getMyAppearance.mockResolvedValue(account({saved: false}));
    login();
    const {result} = mount();
    await ready(result);
    expect(service.saveMyAppearance).toHaveBeenCalledWith({theme: "default", mode: "dark", eventsEnabled: null});
});

test("saved=true: ThemeProvider nhận theme/mode của tài khoản, không lưu ngược lại", async () => {
    jest.useFakeTimers();
    service.getMyAppearance.mockResolvedValue(account({theme: "theme_2", mode: "dark"}));
    login();
    const {result} = mount();
    await ready(result);
    expect(result.current.t.theme).toBe("theme_2");
    expect(result.current.t.mode).toBe("dark");
    await tick(2000);
    expect(service.saveMyAppearance).not.toHaveBeenCalled();
});

test("đổi theme khi đang có sự kiện: chờ 500 ms rồi lưu một lần; tắt gói thì về nền cá nhân", async () => {
    jest.useFakeTimers();
    service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
    login();
    const {result} = mount();
    await ready(result);
    expect(result.current.a.backgroundUrl).toBe(EVENT.backgroundUrl);
    expect(result.current.a.frameUrl).toBe(EVENT.frameUrl);

    act(() => result.current.t.setTheme("theme_1"));
    await tick(300);
    act(() => result.current.t.setTheme("theme_4"));
    await tick(499);
    expect(service.saveMyAppearance).not.toHaveBeenCalled();
    await tick(1);
    expect(service.saveMyAppearance).toHaveBeenCalledTimes(1);
    expect(service.saveMyAppearance).toHaveBeenCalledWith({theme: "theme_4", mode: null, eventsEnabled: null});

    await act(() => result.current.a.setEventDisabled(true));
    expect(service.setEventDisabled).toHaveBeenCalledWith(3, true);
    expect(result.current.a.eventActive).toBe(false);
    expect(result.current.a.backgroundUrl).toBe("https://x/mine.jpg");
    expect(result.current.a.frameUrl).toBeNull();
    expect(result.current.a.popupDue).toBe(false);
});

test("đã đăng nhập: markSeen đổi ngay trên máy, API lỗi chỉ ghi log", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
    service.markEventSeen.mockRejectedValue(new Error("mạng"));
    login();
    const {result} = mount();
    await ready(result);
    expect(result.current.a.popupDue).toBe(true);
    await act(() => result.current.a.markSeen({popup: true}));
    expect(service.markEventSeen).toHaveBeenCalledWith(3, {popup: true});
    expect(result.current.a.popupDue).toBe(false);
    expect(result.current.a.songDue).toBe(true);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
});

test("saveSettings tắt mọi sự kiện; API lỗi thì ném ra và trả lại như cũ", async () => {
    service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
    login();
    const {result} = mount();
    await ready(result);
    service.saveMyAppearance.mockResolvedValueOnce(account({eventsEnabled: false}));
    await act(() => result.current.a.saveSettings({eventsEnabled: false}));
    expect(service.saveMyAppearance).toHaveBeenLastCalledWith({theme: null, mode: null, eventsEnabled: false});
    expect(result.current.a.eventActive).toBe(false);

    service.saveMyAppearance.mockRejectedValueOnce(new Error("500"));
    await act(async () => {
        await expect(result.current.a.saveSettings({eventsEnabled: true})).rejects.toThrow("500");
    });
    expect(result.current.a.appearance.eventsEnabled).toBe(false);
});

test("khách: không gọi /me; tắt gói và đã xem được ghi vào localStorage", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 28, 9, 0));
    service.getActiveEvent.mockResolvedValue(PUBLIC_EVENT);
    setGuest();
    const {result} = mount();
    await ready(result);
    expect(result.current.a.appearance).toBeNull();
    expect(result.current.a.backgroundUrl).toBe(EVENT.backgroundUrl);
    expect(result.current.a.popupDue).toBe(true);
    expect(result.current.a.songDue).toBe(true);

    await act(() => result.current.a.markSeen({popup: true}));
    expect(result.current.a.popupDue).toBe(false);
    expect(result.current.a.songDue).toBe(true);
    expect(JSON.parse(localStorage.getItem("eventState:3")).popupDate).toBe("2026-12-28");

    jest.setSystemTime(new Date(2026, 11, 29, 0, 5));
    await act(() => result.current.a.refresh());
    expect(result.current.a.popupDue).toBe(true);

    await act(() => result.current.a.setEventDisabled(true));
    expect(JSON.parse(localStorage.getItem("eventState:3")).disabled).toBe(true);
    expect(result.current.a.eventActive).toBe(false);
    expect(result.current.a.event.disabled).toBe(true);
    expect(result.current.a.backgroundUrl).toBeNull();

    act(() => result.current.t.setTheme("theme_1"));
    await tick(1000);
    expect(service.getMyAppearance).not.toHaveBeenCalled();
    expect(service.saveMyAppearance).not.toHaveBeenCalled();
    expect(service.setEventDisabled).not.toHaveBeenCalled();
    expect(service.markEventSeen).not.toHaveBeenCalled();
});

test("hết ngày cuối: refresh() không còn gói → eventActive=false", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 28, 23, 50));
    service.getMyAppearance.mockResolvedValueOnce(account({event: EVENT}));
    login();
    const {result} = mount();
    await ready(result);
    expect(result.current.a.eventActive).toBe(true);
    jest.setSystemTime(new Date(2026, 11, 29, 0, 10));
    await act(() => result.current.a.refresh());
    expect(result.current.a.eventActive).toBe(false);
    expect(result.current.a.backgroundUrl).toBe("https://x/mine.jpg");
});

test("đăng xuất: tải lại theo khách, không giữ nền của tài khoản; phản hồi cũ đến muộn bị bỏ", async () => {
    login();
    const {result} = mount();
    await ready(result);
    let late;
    service.getMyAppearance.mockReturnValueOnce(new Promise((r) => { late = r; }));
    act(() => { result.current.a.refresh(); });
    act(() => setGuest());
    expect(result.current.a.backgroundUrl).toBeNull();
    await ready(result);
    expect(service.getActiveEvent).toHaveBeenCalledTimes(1);
    await act(async () => late(account({theme: "theme_2"})));
    expect(result.current.a.appearance).toBeNull();
    expect(result.current.t.theme).toBe("default");
});

test("setAvatarUrl cập nhật appearance và user.avatar", async () => {
    login();
    const {result} = mount();
    await ready(result);
    act(() => result.current.a.setAvatarUrl("https://x/new.png"));
    expect(result.current.a.appearance.avatarUrl).toBe("https://x/new.png");
    expect(getAuthState().user.avatar).toBe("https://x/new.png");
});

test.each([["light", "0.4"], ["dark", "0.45"]])("AppBackground (%s): ảnh phủ kín kèm lớp phủ %s", (mode, opacity) => {
    localStorage.setItem("appMode", mode);
    const {container} = render(<ThemeProvider><AppBackground url="https://x/bg.jpg"/></ThemeProvider>);
    const root = container.firstChild;
    expect(root.className).toMatch(/fixed.*inset-0|inset-0.*fixed/);
    expect(root.className).toMatch(/-z-10/);
    expect(root.className).toMatch(/pointer-events-none/);
    expect(container.querySelector("img").getAttribute("src")).toBe("https://x/bg.jpg");
    expect(container.querySelector("img").className).toMatch(/object-cover/);
    const overlay = container.querySelector("[data-bg-overlay]");
    expect(overlay.className).toMatch(/\bbg-bg\b/);
    expect(overlay.style.opacity).toBe(opacity);
});

test("AppBackground không có url → không render gì", () => {
    const {container} = render(<ThemeProvider><AppBackground url={null}/></ThemeProvider>);
    expect(container.firstChild).toBeNull();
});

test("phản hồi không có trường saved (dữ liệu lạ) thì không tự ghi lên tài khoản", async () => {
    service.getMyAppearance.mockResolvedValue([]);
    login();
    const {result} = mount();
    await ready(result);
    expect(service.saveMyAppearance).not.toHaveBeenCalled();
});

test("setBackgroundUrl đổi ảnh nền riêng ngay, không gọi lại BE; gỡ thì hết", async () => {
    login();
    const {result} = mount();
    await ready(result);
    act(() => result.current.a.setBackgroundUrl("https://x/new.jpg"));
    expect(result.current.a.appearance.backgroundUrl).toBe("https://x/new.jpg");
    expect(result.current.a.backgroundUrl).toBe("https://x/new.jpg");
    act(() => result.current.a.setBackgroundUrl(null));
    expect(result.current.a.backgroundUrl).toBeNull();
    expect(service.getMyAppearance).toHaveBeenCalledTimes(1);
});

test("setEventDisabled lỗi BE: hoàn tác state và ném lỗi", async () => {
    service.getMyAppearance.mockResolvedValue(account({event: {...EVENT, disabled: true}}));
    service.setEventDisabled.mockRejectedValue(new Error("500"));
    login();
    const {result} = mount();
    await ready(result);
    await act(async () => {
        await expect(result.current.a.setEventDisabled(false)).rejects.toThrow("500");
    });
    expect(result.current.a.event.disabled).toBe(true);
    expect(result.current.a.eventActive).toBe(false);
});

describe("tab mở lâu: hỏi lại khi quay lại", () => {
    const comeBack = () => act(async () => { window.dispatchEvent(new Event("focus")); });
    const visibility = (state) => act(async () => {
        Object.defineProperty(document, "visibilityState", {configurable: true, get: () => state});
        document.dispatchEvent(new Event("visibilitychange"));
    });
    afterEach(() => { delete document.visibilityState; });

    async function mountLoggedIn() {
        jest.useFakeTimers();
        service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
        login();
        const view = mount();
        await ready(view.result);
        service.getMyAppearance.mockClear();
        return view;
    }

    test("focus / visible gọi lại, không quá 1 lần mỗi 60 giây", async () => {
        const {unmount} = await mountLoggedIn();
        await comeBack();
        await visibility("visible");
        expect(service.getMyAppearance).not.toHaveBeenCalled();
        await tick(60_000);
        await visibility("visible");
        await comeBack();
        expect(service.getMyAppearance).toHaveBeenCalledTimes(1);
        await tick(60_000);
        await comeBack();
        expect(service.getMyAppearance).toHaveBeenCalledTimes(2);
        unmount();
        await tick(60_000);
        await comeBack();
        expect(service.getMyAppearance).toHaveBeenCalledTimes(2);
    });

    test("tab bị ẩn thì không gọi", async () => {
        await mountLoggedIn();
        await tick(60_000);
        await visibility("hidden");
        expect(service.getMyAppearance).not.toHaveBeenCalled();
    });

    test("BE chưa kịp ghi đã xem: bản tải lại không làm popup/bài hiện lại trong ngày, sang ngày thì hiện", async () => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 11, 28, 23, 58));
        service.getMyAppearance.mockResolvedValue(account({event: EVENT}));
        login();
        const {result} = mount();
        await ready(result);
        await act(async () => { await result.current.a.markSeen({popup: true, song: true}); });
        await tick(60_000);
        await comeBack();
        expect(result.current.a.popupDue).toBe(false);
        expect(result.current.a.songDue).toBe(false);
        await tick(120_000);
        await comeBack();
        expect(result.current.a.popupDue).toBe(true);
        expect(result.current.a.songDue).toBe(true);
    });

    test("bản tải dở (hỏi trước khi người dùng tắt sự kiện) không ghi đè lựa chọn mới", async () => {
        const {result} = await mountLoggedIn();
        let resolve;
        service.getMyAppearance.mockImplementation(() => new Promise((r) => { resolve = r; }));
        await tick(60_000);
        await comeBack();
        await act(async () => { await result.current.a.setEventDisabled(true); });
        await act(async () => { resolve(account({event: EVENT})); });
        expect(result.current.a.eventActive).toBe(false);
    });
});
