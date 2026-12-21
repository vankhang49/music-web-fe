import {useEffect, useState} from "react";
import * as authenticationService from "../core/services/AuthenticationService";

const readUser = () => {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
        return null;
    }
};

export const hasAdminRole = (user) =>
    Array.isArray(user?.roles) && user.roles.some((role) => role?.roleName === "ROLE_ADMIN");

/**
 * Quyền vào trang quản trị: "login" (chưa đăng nhập), "allowed", "denied", hoặc "checking"
 * khi user đã lưu không kèm vai trò và phải hỏi máy chủ (/api/auth/user-role).
 */
export function useAdminAccess() {
    const [access, setAccess] = useState(() => {
        const user = readUser();
        if (!user) return "login";
        return hasAdminRole(user) ? "allowed" : "checking";
    });

    useEffect(() => {
        if (access !== "checking") return undefined;
        let alive = true;
        authenticationService.isAdmin().then(
            (admin) => alive && setAccess(admin ? "allowed" : "denied"),
            () => alive && setAccess("denied")
        );
        return () => {
            alive = false;
        };
    }, [access]);

    return access;
}
