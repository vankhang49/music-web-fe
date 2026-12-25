import axios from "axios";
import axiosClient from "../../utils/axiosClient";
import { toast } from "react-toastify";
import { readUser } from "../../utils/readUser";

const baseURL = process.env.REACT_APP_API_URL;

axios.defaults.withCredentials = true;

export const login = async (data) => {
    try {
        const response = await axios.post(`${baseURL}/api/auth/authenticate`, data)
        console.log(response.data);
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

export const getYourProfile = async (token) => {
    try{
        const response = await axiosClient.get(`get-profile`);
        console.log(response.data)
        return response.data;
    }catch(err){
        console.log(err);
    }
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
export const logout = async() => {
    try {
        const user = readUser();
        const userId = user?.userId ?? user?.uid;
        if (userId !== undefined && userId !== null) await axiosClient.post(`logout?userId=${userId}`);
        localStorage.removeItem("user");
        window.location.href = "/";
    } catch (e) {
        throw e;
    }
}

export const isAuthenticated = () =>{
    const userId = readUser()?.userId;
    return userId !== undefined && userId !== null;
}
export const getRoles = async () => {
    try {
        const response = await axiosClient.get(`${baseURL}/api/auth/user-role`)
        return Array.isArray(response.data) ? response.data : [];
    } catch (e) {
        // Lỗi mạng/máy chủ khác với "không có vai trò": để nơi gọi phân biệt và cho thử lại.
        throw e;
    }
}
export const isAdmin = async() =>{
    const roles = await getRoles();
    return roles.some(role => role.roleName === 'ROLE_ADMIN');

}
export const isAssistant = async() =>{
    const roles = await getRoles();
    return roles.some(role => role.roleName === 'ROLE_ASSISTANT');

}
export const isListener = async() =>{
    const roles = await getRoles();
    return roles.some(role => role.roleName === 'ROLE_LISTENER');

}


export const adminOnly = () =>{
    return this.isAuthenticated() && this.isAdmin();
}