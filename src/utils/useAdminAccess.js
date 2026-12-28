import {useAuth} from "../core/contexts/AuthContext";

// get-profile trả vai trò dạng chuỗi ("ROLE_ADMIN"); vẫn nhận dạng cũ {roleName}.
const roleName = (role) => (typeof role === "string" ? role : role?.roleName);
const hasRole = (roles, name) => Array.isArray(roles) && roles.some((role) => roleName(role) === name);

/** ROLE_ADMIN → "admin", ROLE_ASSISTANT → "assistant" (quản lý nội dung như admin), còn lại → "denied". */
export const accessFromRoles = (roles) =>
    hasRole(roles, "ROLE_ADMIN") ? "admin" : hasRole(roles, "ROLE_ASSISTANT") ? "assistant" : "denied";

/** Trang chỉ admin được vào: gói sự kiện, quản lý người dùng/cộng tác viên và danh sách phát của mọi người dùng (máy chủ trả 403 cho trợ lý). */
export const ADMIN_ONLY_PATHS = [
    "/dashboard/collaborators", "/dashboard/playlists",
    "/dashboard/events", "/dashboard/event-create", "/dashboard/event-update",
];
// react-router so khớp đường dẫn không phân biệt hoa thường nên ở đây cũng vậy.
export const isAdminOnlyPath = (pathname) => {
    const path = String(pathname).toLowerCase();
    return ADMIN_ONLY_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
};

/** Vào được trang quản trị (admin hoặc trợ lý) theo danh sách vai trò. */
export const canAccessDashboard = (roles) => accessFromRoles(roles) !== "denied";

/**
 * Quyền vào trang quản trị, theo vai trò trong get-profile (giữ trong bộ nhớ):
 * "checking" (đang tải thông tin đăng nhập), "error" (get-profile lỗi mạng/5xx — hiện Thử lại),
 * "login" (khách), "admin", "assistant", "denied".
 */
export function useAdminAccess() {
    const {status, user} = useAuth();
    if (status === "loading") return "checking";
    if (status === "error") return "error";
    if (status !== "authenticated") return "login";
    return accessFromRoles(user?.roles);
}
