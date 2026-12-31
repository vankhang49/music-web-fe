import {useEffect, useMemo, useSyncExternalStore} from "react";
import {getProfile} from "../services/AuthenticationService";
import {
    __onResetAuth,
    clearAuth,
    getAuthState,
    isCurrentGeneration,
    nextGeneration,
    patchUser,
    setAuthenticated,
    setAuthError,
    setAuthLoading,
    setGuest,
    subscribeAuth,
    toAuthUser,
} from "../auth/authStore";

// Bản cũ lưu user (có thể kèm JWT) ở localStorage["user"]: xoá một lần khi khởi động.
const LEGACY_USER_KEY = "user";
const purgeLegacyUser = () => {
    try {
        localStorage.removeItem(LEGACY_USER_KEY);
    } catch (e) {
        /* localStorage bị chặn: không có gì để xoá */
    }
};

/**
 * Gọi get-profile (cookie httpOnly) và cập nhật trạng thái trong bộ nhớ.
 * 200 kèm userId → authenticated; 401/403 → guest (im lặng);
 * lỗi mạng/5xx → error + console.error (không coi là khách: cookie có thể vẫn còn, cho "Thử lại").
 * Gọi lại khi đang error (nút Thử lại) thì chuyển loading trong lúc chờ. Trả về trạng thái sau khi gọi.
 */
export async function refreshAuth() {
    const g = nextGeneration();
    if (getAuthState().status === "error") setAuthLoading();
    try {
        const user = toAuthUser(await getProfile());
        if (!isCurrentGeneration(g)) return getAuthState();
        if (user) setAuthenticated(user);
        else {
            console.error("get-profile trả về dữ liệu không có userId");
            setGuest();
        }
    } catch (error) {
        if (!isCurrentGeneration(g)) return getAuthState();
        const status = error?.response?.status;
        if (status === 401 || status === 403) setGuest();
        else {
            console.error("Không lấy được thông tin đăng nhập", error);
            setAuthError();
        }
    }
    return getAuthState();
}

// Mỗi lần tải trang chỉ hỏi BE một lần, kể cả khi provider mount lại.
let boot = null;
__onResetAuth(() => {
    boot = null;
});
const bootAuth = () => {
    if (!boot) {
        purgeLegacyUser();
        boot = refreshAuth();
    }
    return boot;
};

/** Bọc ngoài các phần dùng thông tin đăng nhập (App.js). Khi mount: xoá khoá cũ, gọi get-profile một lần. */
export function AuthProvider({children}) {
    useEffect(() => {
        bootAuth();
    }, []);
    return children;
}

/**
 * { status: "loading" | "guest" | "authenticated" | "error", user: {userId, fullName, avatar, email, roles} | null,
 *   refresh(), setUser(patch), clear() }
 * Đọc thẳng từ bộ nhớ dùng chung nên axiosClient/services và giao diện luôn thấy cùng một trạng thái.
 */
export function useAuth() {
    const state = useSyncExternalStore(subscribeAuth, getAuthState);
    return useMemo(() => ({...state, refresh: refreshAuth, setUser: patchUser, clear: clearAuth}), [state]);
}
