import axios from 'axios';
import {toast} from "react-toastify";
import {authApiUrl} from "./authApiUrl";
import {clearAuth, getAuthState} from "../core/auth/authStore";

const axiosClient = axios.create({
  baseURL: `${authApiUrl()}/api/auth`,
    withCredentials: true,
});

// Bắt buộc gửi header `Authorization: Bearer` (rỗng): filter của BE chỉ đọc cookie httpOnly khi có header này.
// Header này cũng chống CSRF: form từ site khác không tự đặt được nó. Không được bỏ.
axiosClient.interceptors.request.use(
  (config) => {
      config.headers.Authorization = `Bearer`;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Các request đăng nhập/đăng ký: 401 ở đây là sai mật khẩu, không phải hết phiên.
// logout: tự xoá phiên và về trang chủ, không chuyển thêm sang /login.
// get-profile: AuthContext tự xử lý 401 (→ khách), không coi là hết phiên.
export const SESSION_EXPIRED_REASON = "expired";
export const SESSION_EXPIRED_MESSAGE = "Phiên đăng nhập đã hết, vui lòng đăng nhập lại";

const AUTH_ENTRY = /(^|\/)(authenticate|register|oauth2-login|get-profile|logout)(\?|$)/;

/**
 * 401 khi FE đang ở trạng thái đã đăng nhập → phiên đã hết: clear() trong bộ nhớ, chuyển tới /login.
 * Khách hoặc lúc đang tải thông tin đăng nhập thì không làm gì.
 */
export function onResponseError(error, redirect = (path) => window.location.assign(path)) {
  if (error && error.response && error.response.status === 401) {
    const url = (error.config && error.config.url) || "";
    if (!AUTH_ENTRY.test(url) && getAuthState().status === "authenticated") {
      clearAuth();
      toast.warning(SESSION_EXPIRED_MESSAGE);
      // Chuyển trang là tải lại toàn bộ nên toast trên mất: /login đọc ?reason=expired để báo lại.
      if (window.location.pathname !== "/login") redirect(`/login?reason=${SESSION_EXPIRED_REASON}`);
    }
  } else if (error && error.code === "ERR_NETWORK") {
    toast.error("Máy chủ đang gặp sự cố !");
  }
  return Promise.reject(error);
}

axiosClient.interceptors.response.use((response) => response, (error) => onResponseError(error));

export default axiosClient;
