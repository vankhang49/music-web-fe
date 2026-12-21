import {useCallback, useEffect, useState} from "react";
import * as authenticationService from "../core/services/AuthenticationService";
import {readUser} from "./readUser";

const hasRole = (roles, name) => Array.isArray(roles) && roles.some((role) => role?.roleName === name);

/** ROLE_ADMIN → "admin", ROLE_ASSISTANT → "assistant" (quản lý nội dung như admin), còn lại → "denied". */
export const accessFromRoles = (roles) =>
    hasRole(roles, "ROLE_ADMIN") ? "admin" : hasRole(roles, "ROLE_ASSISTANT") ? "assistant" : "denied";

/** Trang chỉ admin được vào: quản lý người dùng/cộng tác viên và danh sách phát của mọi người dùng (máy chủ trả 403 cho trợ lý). */
export const ADMIN_ONLY_PATHS = ["/dashboard/collaborators", "/dashboard/playlists"];
// react-router so khớp đường dẫn không phân biệt hoa thường nên ở đây cũng vậy.
export const isAdminOnlyPath = (pathname) => {
    const path = String(pathname).toLowerCase();
    return ADMIN_ONLY_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
};

/** Vào được trang quản trị (admin hoặc trợ lý) theo danh sách vai trò. */
export const canAccessDashboard = (roles) => accessFromRoles(roles) !== "denied";

/**
 * Quyền vào trang quản trị: "login" (chưa đăng nhập), "admin", "assistant", "denied", "checking"
 * khi user đã lưu không kèm vai trò quản trị và phải hỏi máy chủ (/api/auth/user-role),
 * hoặc "error" khi hỏi máy chủ thất bại (lỗi mạng/5xx) — khác với "denied": giữ nguyên trang và cho thử lại.
 */
export function useAdminAccessState() {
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
            () => alive && setAccess("error")
        );
        return () => {
            alive = false;
        };
    }, [access]);

    const retry = useCallback(() => setAccess((a) => (a === "error" ? "checking" : a)), []);
    return {access, retry};
}

export const useAdminAccess = () => useAdminAccessState().access;
