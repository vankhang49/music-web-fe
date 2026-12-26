/**
 * Thông tin người đăng nhập, chỉ giữ trong bộ nhớ (không localStorage/sessionStorage).
 * Lấy từ BE (get-profile, dùng cookie httpOnly) mỗi lần tải trang — xem core/contexts/AuthContext.
 * Module này dùng chung cho React (useAuth) và code ngoài React (axiosClient, services).
 *
 * status: "loading" (chưa biết) | "guest" | "authenticated"
 *       | "error" (get-profile lỗi mạng/5xx: chưa biết có đăng nhập không — trang cần đăng nhập hiện "Thử lại",
 *         phần còn lại hiển thị như khách).
 */
const INITIAL = Object.freeze({status: "loading", user: null});
const GUEST = Object.freeze({status: "guest", user: null});
const ERROR = Object.freeze({status: "error", user: null});

let state = INITIAL;
// Mỗi lần gọi get-profile hoặc clear() tăng số này; phản hồi cũ đến muộn sẽ bị bỏ qua.
let generation = 0;
const listeners = new Set();

const emit = (next) => {
    state = next;
    listeners.forEach((listener) => listener());
};

export const getAuthState = () => state;

export const subscribeAuth = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** Chỉ giữ các trường cần cho giao diện; body BE có thêm gì (token...) cũng không giữ. */
export const toAuthUser = (data) => {
    if (!data || typeof data !== "object" || data.userId === undefined || data.userId === null) return null;
    const {userId, fullName = null, avatar = null, email = null, roles} = data;
    return {userId, fullName, avatar, email, roles: Array.isArray(roles) ? roles : []};
};

export const setAuthenticated = (user) => emit({status: "authenticated", user});

export const setGuest = () => emit(GUEST);

export const setAuthError = () => emit(ERROR);

/** Thử lại sau lỗi: hiện trạng thái đang tải trong lúc chờ. */
export const setAuthLoading = () => emit(INITIAL);

/** Đăng xuất hoặc hết phiên. Huỷ kết quả get-profile đang chờ. */
export const clearAuth = () => {
    generation += 1;
    emit(GUEST);
};

/** Cập nhật tên/ảnh sau khi sửa hồ sơ, không gọi BE. */
export const patchUser = (patch) => {
    if (state.status !== "authenticated" || !state.user) return;
    emit({...state, user: {...state.user, ...patch}});
};

export const nextGeneration = () => {
    generation += 1;
    return generation;
};
export const isCurrentGeneration = (g) => g === generation;

/** Chỉ dùng trong test. */
export const __resetAuthForTests = () => {
    generation = 0;
    resetHooks.forEach((fn) => fn());
    emit(INITIAL);
};
const resetHooks = [];
export const __onResetAuth = (fn) => resetHooks.push(fn);
