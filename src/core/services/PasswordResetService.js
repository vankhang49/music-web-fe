import axios from "axios";

const baseURL = process.env.REACT_APP_API_URL;

// Hai endpoint công khai (không cần đăng nhập). Lỗi được ném lại dạng {status, message, errors}.
const post = async (path, body) => {
    try {
        const response = await axios.post(`${baseURL}/api/public/password-reset/${path}`, body, {withCredentials: false});
        return response.data;
    } catch (error) {
        const data = error?.response?.data;
        throw {
            status: error?.response?.status ?? 0,
            message: (data && data.message) || "Không kết nối được máy chủ. Vui lòng thử lại.",
            errors: (data && data.errors) || {},
        };
    }
};

/** Yêu cầu gửi mã đặt lại mật khẩu qua email. 200 luôn kèm thông báo chung (không lộ email có tồn tại hay không). */
export const requestPasswordReset = (email) => post("request", {email});

/** Đặt mật khẩu mới bằng mã 6 số đã gửi qua email. */
export const confirmPasswordReset = ({email, code, newPassword, confirmPassword}) =>
    post("confirm", {email, code, newPassword, confirmPassword});
