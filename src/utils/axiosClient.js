import axios from 'axios';
import {toast} from "react-toastify";

const apiUrl = process.env.REACT_APP_API_URL;
const axiosClient = axios.create({
  baseURL: `${apiUrl}/api/auth`,
    withCredentials: true,
});

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch (e) {
    return null;
  }
};

// Máy chủ chỉ đọc JWT trong cookie `token` khi request có header bắt đầu bằng "Bearer".
axiosClient.interceptors.request.use(
  (config) => {
      config.headers.Authorization = `Bearer`;
      const user = readUser();
      if (user && user.userId !== undefined && user.userId !== null) config.headers.userId = user.userId;
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Các request đăng nhập/đăng ký: 401 ở đây là sai mật khẩu, không phải hết phiên.
const AUTH_ENTRY = /(^|\/)(authenticate|register|oauth2-login)(\?|$)/;

/**
 * 401 khi FE vẫn tưởng đang đăng nhập → phiên đã hết: xoá user, chuyển tới /login.
 * Người chưa đăng nhập (không có user) thì không bị chuyển trang.
 */
export function onResponseError(error, redirect = (path) => window.location.assign(path)) {
  if (error && error.response && error.response.status === 401) {
    const url = (error.config && error.config.url) || "";
    if (!AUTH_ENTRY.test(url) && localStorage.getItem("user") !== null) {
      localStorage.removeItem("user");
      toast.warning("Phiên đăng nhập đã hết, vui lòng đăng nhập lại");
      if (window.location.pathname !== "/login") redirect("/login");
    }
  } else if (error && error.code === "ERR_NETWORK") {
    toast.error("Máy chủ đang gặp sự cố !");
  }
  return Promise.reject(error);
}

axiosClient.interceptors.response.use((response) => response, (error) => onResponseError(error));

export default axiosClient;
