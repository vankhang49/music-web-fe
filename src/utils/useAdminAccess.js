import {useEffect, useState} from "react";
import * as authenticationService from "../core/services/AuthenticationService";

const readUser = () => {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
        return null;
    }
};

const hasRole = (roles, name) => Array.isArray(roles) && roles.some((role) => role?.roleName === name);

/** ROLE_ADMIN → "admin", ROLE_ASSISTANT → "assistant" (quản lý nội dung như admin), còn lại → "denied". */
export const accessFromRoles = (roles) =>
    hasRole(roles, "ROLE_ADMIN") ? "admin" : hasRole(roles, "ROLE_ASSISTANT") ? "assistant" : "denied";

/** Trang chỉ admin được vào: quản lý người dùng/cộng tác viên và danh sách phát của mọi người dùng (máy chủ trả 403 cho trợ lý). */
export const ADMIN_ONLY_PATHS = ["/dashboard/collaborators", "/dashboard/playlists"];
export const isAdminOnlyPath = (pathname) =>
    ADMIN_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Quyền vào trang quản trị: "login" (chưa đăng nhập), "admin", "assistant", "denied", hoặc "checking"
 * khi user đã lưu không kèm vai trò quản trị và phải hỏi máy chủ (/api/auth/user-role).
 */
export function useAdminAccess() {
    const [access, setAccess] = useState(() => {
        const user = readUser();
        if (!user) return "login";
        const local = accessFromRoles(user.roles);
        return local === "denied" ? "checking" : local;
    });

    useEffect(() => {
        if (access !== "checking") return undefined;
        let alive = true;
        authenticationService.getRoles().then(
            (roles) => alive && setAccess(accessFromRoles(roles)),
            () => alive && setAccess("denied")
        );
        return () => {
            alive = false;
        };
    }, [access]);

    return access;
}
