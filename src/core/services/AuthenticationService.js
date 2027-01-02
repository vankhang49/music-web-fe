import axios from "axios";
import axiosClient from "../../utils/axiosClient";
import { toast } from "react-toastify";
import { authApiUrl } from "../../utils/authApiUrl";
import { readUser } from "../../utils/readUser";
import { clearAuth, getAuthState } from "../auth/authStore";

const baseURL = authApiUrl();

axios.defaults.withCredentials = true;

export const login = async (data) => {
    try {
        const response = await axios.post(`${baseURL}/api/auth/authenticate`, data)
        return response.data;
    } catch (error) {
        toast.error(error.response
            ? error.response.data?.message || "Đăng nhập thất bại"
            : "Lỗi mạng, vui lòng thử lại");
        throw error;
    }
}

export const register = async (userData) => {
    try{
        const response = await axios.post(`${baseURL}/api/auth/register`, userData)
        return response.data;
    }catch(error){
        throw error.response.data.errors;
    }
}

/** Hồ sơ người đang đăng nhập theo cookie (kèm roles). Lỗi (401 khách, mạng, 5xx) được ném ra để AuthContext phân biệt. */
export const getProfile = async () => {
    const response = await axiosClient.get(`get-profile`);
    return response.data;
}

export const updatePasswordUser = async (userData, token) => {
    const userId = readUser()?.userId;
    if (userId === undefined || userId === null) {
        throw new Error("Bạn chưa đăng nhập, không thể đổi mật khẩu");
    }
    try{
        const response = await axiosClient.put(`update-password/${userId}`, userData);
        console.log(response)
        return response.data;
    }catch(err){
        console.log(err)
        err.message = "Cập nhật mật khẩu thất bại!"
        throw err.response.data.errors;
    }
}

/**AUTHENTICATION CHECKER */
/** Luôn gọi BE để xoá cookie (kể cả khi FE đang coi là khách); dù BE lỗi vẫn xoá phiên trong bộ nhớ và về trang chủ. */
export const logout = async() => {
    try {
        await axiosClient.post(`logout`);
    } finally {
        clearAuth();
        window.location.href = "/";
    }
}

/** Theo trạng thái trong bộ nhớ (lấy từ get-profile). Trong component nên dùng useAuth() để tự cập nhật. */
export const isAuthenticated = () => getAuthState().status === "authenticated";
