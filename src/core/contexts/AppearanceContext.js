import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {getChosenMode, THEMES, useTheme} from "../../ui/theme/ThemeProvider";
import * as appearanceService from "../services/AppearanceService";
import {resolveAppearance} from "../appearance/resolve";
import * as guestEventState from "../appearance/guestEventState";
import {useAuth} from "./AuthContext";

const AppearanceContext = createContext(null);
const GUEST = "guest";
const SAVE_DELAY = 500;

/** Ngày theo giờ máy, dạng YYYY-MM-DD. */
const localDate = () => {
    const d = new Date();
    const two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

/**
 * Quyết định giao diện đang áp dụng (ảnh nền, khung, gói sự kiện) và đồng bộ bộ màu/chế độ với tài khoản.
 * Phải nằm trong ThemeProvider.
 */
export function AppearanceProvider({children}) {
    const {status: authStatus, user, setUser} = useAuth();
    const {theme, mode, setTheme, setMode} = useTheme();
    const isUser = authStatus === "authenticated";
    // Chủ của dữ liệu: null = chưa biết; get-profile lỗi thì hiển thị như khách.
    const owner = authStatus === "loading" ? null : isUser ? `user:${user.userId}` : GUEST;

    // data.owner khác owner hiện tại = dữ liệu của phiên trước, không được dùng.
    const [data, setData] = useState({owner: null, appearance: null, event: null});
    // Đã đồng bộ theme/mode lần đầu cho ai; baseline = giá trị tài khoản đang giữ.
    const [syncedOwner, setSyncedOwner] = useState(null);
    const baseline = useRef(null);
    const requestId = useRef(0);
    const ownerRef = useRef(owner);
    ownerRef.current = owner;
    const themeRef = useRef({theme, mode});
    themeRef.current = {theme, mode};

    /** Sửa dữ liệu trên máy, chỉ khi vẫn là của người `who`. */
    const patch = useCallback((who, change) => {
        setData((d) => (d.owner === who ? {...d, ...change(d)} : d));
    }, []);
    const patchAppearance = useCallback(
        (who, fields) => patch(who, (d) => ({appearance: d.appearance && {...d.appearance, ...fields}})),
        [patch]
    );
    const patchEvent = useCallback(
        (who, fields) => patch(who, (d) => ({event: d.event && {...d.event, ...fields}})),
        [patch]
    );

    /** Lần tải đầu của một tài khoản: tài khoản đã lưu thì áp xuống máy, chưa thì đưa lựa chọn ở máy lên. */
    const syncTheme = useCallback((who, appearance, before) => {
        if (baseline.current?.owner === who) return;
        const local = themeRef.current;
        if (appearance.saved) {
            const accountTheme = THEMES.includes(appearance.theme) ? appearance.theme : "default";
            baseline.current = {owner: who, theme: accountTheme, mode: appearance.mode || before.mode};
            // Người dùng vừa đổi trong lúc chờ thì giữ lựa chọn mới (sẽ được lưu lên).
            if (local.theme === before.theme) setTheme(accountTheme);
            if (appearance.mode && local.mode === before.mode) setMode(appearance.mode);
        } else {
            baseline.current = {owner: who, ...local};
        }
        // Chỉ đưa lên khi BE nói rõ là tài khoản chưa lưu gì.
        if (appearance.saved === false) {
            appearanceService
                .saveMyAppearance({theme: local.theme, mode: getChosenMode(), eventsEnabled: null})
                .then(() => patchAppearance(who, {theme: local.theme, mode: getChosenMode(), saved: true}))
                .catch((e) => console.error("Không lưu được giao diện lên tài khoản", e));
        }
        setSyncedOwner(who);
    }, [setTheme, setMode, patchAppearance]);

    const refresh = useCallback(async () => {
        const who = ownerRef.current;
        if (!who) return;
        const id = ++requestId.current;
        const stale = () => id !== requestId.current || who !== ownerRef.current;
        if (who === GUEST) {
            const event = await appearanceService.getActiveEvent();
            if (!stale()) setData({owner: who, appearance: null, event});
            return;
        }
        const before = themeRef.current;
        try {
            const appearance = await appearanceService.getMyAppearance();
            if (stale()) return;
            setData({owner: who, appearance, event: appearance.event || null});
            syncTheme(who, appearance, before);
        } catch (e) {
            console.error("Không lấy được giao diện của tài khoản", e);
            if (!stale()) setData((d) => (d.owner === who ? d : {owner: who, appearance: null, event: null}));
        }
    }, [syncTheme]);

    useEffect(() => {
        baseline.current = null;
        setSyncedOwner(null);
        refresh();
    }, [owner, refresh]);

    // Lưu theme/mode sau khi người dùng ngừng đổi 500 ms.
    useEffect(() => {
        const saved = baseline.current;
        if (!isUser || !saved || saved.owner !== owner || syncedOwner !== owner) return undefined;
        if (saved.theme === theme && saved.mode === mode) return undefined;
        const timer = setTimeout(() => {
            baseline.current = {owner, theme, mode};
            const body = {theme, mode: getChosenMode(), eventsEnabled: null};
            appearanceService
                .saveMyAppearance(body)
                .then(() => patchAppearance(owner, {theme, mode: body.mode, saved: true}))
                .catch((e) => console.error("Không lưu được giao diện lên tài khoản", e));
        }, SAVE_DELAY);
        return () => clearTimeout(timer);
    }, [theme, mode, owner, isUser, syncedOwner, patchAppearance]);

    const current = owner !== null && data.owner === owner;
    const appearance = current ? data.appearance : null;
    const today = localDate();

    const event = useMemo(() => {
        if (!current || !data.event) return null;
        if (owner !== GUEST) return data.event;
        const state = guestEventState.get(data.event.eventId);
        return {
            ...data.event,
            disabled: state.disabled,
            popupDue: state.popupDate !== today,
            songDue: state.songDate !== today,
        };
    }, [current, data, owner, today]);

    const resolved = resolveAppearance({
        personalBackground: appearance?.backgroundUrl,
        event,
        eventsEnabled: appearance ? appearance.eventsEnabled : true,
    });
    const eventId = event?.eventId;

    const saveSettings = useCallback(async (partial) => {
        const {theme: nextTheme, mode: nextMode, eventsEnabled} = partial;
        if (baseline.current?.owner === owner) {
            baseline.current = {
                ...baseline.current,
                ...(nextTheme && {theme: nextTheme}),
                ...(nextMode && {mode: nextMode}),
            };
        }
        if (nextTheme) setTheme(nextTheme);
        if (nextMode) setMode(nextMode);
        if (!isUser) return;
        const previous = appearance?.eventsEnabled;
        if (eventsEnabled !== undefined && eventsEnabled !== null) patchAppearance(owner, {eventsEnabled});
        try {
            await appearanceService.saveMyAppearance({
                theme: nextTheme ?? null,
                mode: nextMode ?? null,
                eventsEnabled: eventsEnabled ?? null,
            });
        } catch (e) {
            if (eventsEnabled !== undefined && eventsEnabled !== null) patchAppearance(owner, {eventsEnabled: previous});
            throw e;
        }
    }, [owner, isUser, appearance, setTheme, setMode, patchAppearance]);

    /** Người đã đăng nhập: BE lỗi thì hoàn tác và ném lỗi để nơi gọi báo cho người dùng. */
    const setEventDisabled = useCallback(async (disabled) => {
        if (eventId === undefined) return;
        if (!isUser) {
            guestEventState.set(eventId, {disabled});
            patch(owner, () => ({}));
            return;
        }
        patchEvent(owner, {disabled});
        try {
            await appearanceService.setEventDisabled(eventId, disabled);
        } catch (e) {
            patchEvent(owner, {disabled: !disabled});
            throw e;
        }
    }, [eventId, isUser, owner, patch, patchEvent]);

    const markSeen = useCallback(async ({popup, song}) => {
        if (eventId === undefined) return;
        if (!isUser) {
            const date = localDate();
            guestEventState.set(eventId, {...(popup && {popupDate: date}), ...(song && {songDate: date})});
            patch(owner, () => ({}));
            return;
        }
        patchEvent(owner, {...(popup && {popupDue: false}), ...(song && {songDue: false})});
        try {
            await appearanceService.markEventSeen(eventId, {popup, song});
        } catch (e) {
            console.error("Không ghi được ngày đã xem sự kiện", e);
        }
    }, [eventId, isUser, owner, patch, patchEvent]);

    const setAvatarUrl = useCallback((url) => {
        patchAppearance(owner, {avatarUrl: url});
        setUser({avatar: url});
    }, [owner, patchAppearance, setUser]);

    /** Ảnh nền riêng vừa đổi (url) hoặc vừa gỡ (null); backgroundUrl đang áp dụng tự tính lại. */
    const setBackgroundUrl = useCallback((url) => {
        patchAppearance(owner, {backgroundUrl: url});
    }, [owner, patchAppearance]);

    const popupDue = resolved.eventActive && Boolean(event.popupDue);
    const songDue = resolved.eventActive && Boolean(event.songDue);

    const value = useMemo(() => ({
        status: current ? "ready" : "loading",
        appearance,
        event,
        eventActive: resolved.eventActive,
        backgroundUrl: resolved.backgroundUrl,
        frameUrl: resolved.frameUrl,
        popupDue,
        songDue,
        saveSettings,
        setEventDisabled,
        markSeen,
        refresh,
        setAvatarUrl,
        setBackgroundUrl,
    }), [current, appearance, event, resolved.eventActive, resolved.backgroundUrl, resolved.frameUrl,
        popupDue, songDue, saveSettings, setEventDisabled, markSeen, refresh, setAvatarUrl, setBackgroundUrl]);

    return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export const useAppearance = () => {
    const ctx = useContext(AppearanceContext);
    if (!ctx) throw new Error("useAppearance must be used within an AppearanceProvider");
    return ctx;
};
