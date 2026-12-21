import {useEffect, useState} from "react";

/** Thời gian chờ giữa hai lần gửi mã (máy chủ cũng bỏ qua yêu cầu gửi lại trong 60 giây). */
export const RESEND_COOLDOWN_SECONDS = 60;

// Giống quy tắc của máy chủ (PasswordResetConfirmRequest).
export const PASSWORD_RULE_TEXT =
    "Mật khẩu phải bắt đầu bằng một chữ hoa, chứa ít nhất một chữ thường, một chữ số, ký tự đặc biệt (@$!%*?&/_), và phải dài từ 8 đến 50 ký tự!";
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&/_])[A-Z][A-Za-z\d@$!%*/?&]{7,49}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailRules = {
    required: "Email không được để trống!",
    // Kiểm tra email đã cắt khoảng trắng hai đầu (khi gửi cũng dùng bản đã cắt).
    validate: (v) => EMAIL_PATTERN.test((v || "").trim()) || "Email không đúng định dạng!",
};
/** Chỉ giữ lại chữ số (dán "123 456" → "123456"), tối đa 6 ký tự. */
export const digitsOnly = (v) => String(v ?? "").replace(/\D/g, "").slice(0, 6);
export const codeRules = {
    required: "Mã xác nhận không được để trống!",
    pattern: {value: /^\d{6}$/, message: "Mã xác nhận gồm 6 chữ số!"},
};
export const newPasswordRules = {
    required: "Mật khẩu không được để trống!",
    validate: (v) => (v.length >= 8 && v.length <= 50 && PASSWORD_PATTERN.test(v)) || PASSWORD_RULE_TEXT,
};
export const confirmPasswordRules = (getNewPassword) => ({
    required: "Xác nhận mật khẩu không được để trống!",
    validate: (v) => v === getNewPassword() || "Mật khẩu xác nhận không trùng khớp!",
});

/** Thông báo hiển thị cho lỗi từ PasswordResetService (400/429/503/mạng). */
export const resetErrorMessage = (error) => {
    const first = error?.errors && Object.values(error.errors).find((m) => typeof m === "string");
    // 400 do kiểm tra dữ liệu: máy chủ trả "Validation errors" kèm chi tiết theo trường.
    if (error?.status === 400 && first && /validation/i.test(error.message || "")) return first;
    return error?.message || "Có lỗi xảy ra. Vui lòng thử lại.";
};

/** Đếm ngược theo giây; start() đặt lại về `seconds`. */
export function useCountdown() {
    const [left, setLeft] = useState(0);
    useEffect(() => {
        if (left <= 0) return undefined;
        const id = setTimeout(() => setLeft((n) => n - 1), 1000);
        return () => clearTimeout(id);
    }, [left]);
    return [left, setLeft];
}
