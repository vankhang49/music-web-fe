import {act, renderHook} from "@testing-library/react";
import {
    PASSWORD_RULE_TEXT, codeRules, confirmPasswordRules, emailRules, newPasswordRules, resetErrorMessage, useCountdown,
} from "../passwordResetForm";

const okPassword = (v) => newPasswordRules.validate(v) === true;

test("mật khẩu mới theo đúng quy tắc của máy chủ", () => {
    expect(okPassword("Abcdef1@")).toBe(true);
    expect(okPassword("Abcdef1/x")).toBe(true);
    for (const bad of ["abcdef1@", "Abcdefg@", "Abcdefgh1", "Ab1@", "Abcdef1_", `A1a@${"x".repeat(50)}`]) {
        expect(newPasswordRules.validate(bad)).toBe(PASSWORD_RULE_TEXT);
    }
});

test("mã 6 chữ số", () => {
    expect(codeRules.pattern.value.test("123456")).toBe(true);
    for (const bad of ["12345", "1234567", "12a456", ""]) expect(codeRules.pattern.value.test(bad)).toBe(false);
});

test("email", () => {
    expect(emailRules.pattern.value.test("nguoi.dung@example.test")).toBe(true);
    expect(emailRules.pattern.value.test("khong-hop-le")).toBe(false);
});

test("xác nhận mật khẩu phải trùng", () => {
    const rules = confirmPasswordRules(() => "Abcdef1@");
    expect(rules.validate("Abcdef1@")).toBe(true);
    expect(rules.validate("Abcdef1#")).toBe("Mật khẩu xác nhận không trùng khớp!");
});

test("resetErrorMessage: 400/429/503/mạng", () => {
    expect(resetErrorMessage({status: 400, message: "Mã không hợp lệ hoặc đã hết hạn."})).toBe("Mã không hợp lệ hoặc đã hết hạn.");
    expect(resetErrorMessage({status: 400, message: "Validation errors", errors: {email: "Email không đúng định dạng!"}})).toBe("Email không đúng định dạng!");
    expect(resetErrorMessage({status: 429, message: "Bạn thao tác quá nhiều lần, vui lòng thử lại sau."})).toBe("Bạn thao tác quá nhiều lần, vui lòng thử lại sau.");
    expect(resetErrorMessage({status: 503, message: "Chức năng quên mật khẩu chưa được cấu hình gửi email."})).toBe("Chức năng quên mật khẩu chưa được cấu hình gửi email.");
    expect(resetErrorMessage(undefined)).toMatch(/thử lại/);
});

test("useCountdown đếm ngược về 0", () => {
    jest.useFakeTimers();
    const {result} = renderHook(() => useCountdown());
    act(() => result.current[1](3));
    expect(result.current[0]).toBe(3);
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current[0]).toBe(2);
    act(() => jest.advanceTimersByTime(1000));
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current[0]).toBe(0);
    jest.useRealTimers();
});
