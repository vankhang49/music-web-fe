import {getAuthState} from "../core/auth/authStore";

/** User đang đăng nhập (trong bộ nhớ, lấy từ get-profile); khách hoặc đang tải → null. */
export const readUser = () => getAuthState().user;
