import {Navigate, Outlet, useLocation} from "react-router-dom";
import React, {useMemo, useState} from "react";
import {AppBackground, DashboardShell} from "../ui";
import {useAppearance} from "../core/contexts/AppearanceContext";
import {navigationDashboardItems1} from "../data";
import {SidebarDashboardMobile} from "../components/SideBar/SidebarDashboardMobile";
import {ModalMenuHeader} from "../components/Modal/ModalMenuHeader";
import {ModalSelectTheme} from "../components/Modal/ModalSelectTheme";
import {isAdminOnlyPath, useAdminAccess} from "../utils/useAdminAccess";
import {useAuth} from "../core/contexts/AuthContext";
import {AuthCheckError} from "../components/AuthCheckError/AuthCheckError";

// Các trang tạo/sửa thuộc cùng mục với trang danh sách.
const MATCH = {
    dashboard: {exact: true},
    songs: {match: ['/dashboard/songs', '/dashboard/song-create', '/dashboard/song-update/:id']},
    artists: {match: ['/dashboard/artists', '/dashboard/artist-create', '/dashboard/artist-update/:id']},
    albums: {match: ['/dashboard/albums', '/dashboard/album-create', '/dashboard/album-update/:id']},
    events: {match: ['/dashboard/events', '/dashboard/event-create', '/dashboard/event-update/:id']},
};

function LayoutDashboard() {
    const [openMenu, setOpenMenu] = useState(false);
    const [openAccount, setOpenAccount] = useState(false);
    const [openTheme, setOpenTheme] = useState(false);
    const {user} = useAuth();
    const avatar = user?.avatar;
    const userName = user?.fullName || '';
    const {backgroundUrl, frameUrl} = useAppearance();

    const {pathname} = useLocation();
    const access = useAdminAccess();

    // Trợ lý quản lý nội dung như admin nhưng không thấy mục quản lý người dùng.
    const items = useMemo(
        () => navigationDashboardItems1
            .filter((item) => access === "admin" || !isAdminOnlyPath(item.link))
            .map((item) => ({...item, ...MATCH[item.id]})),
        [access]
    );

    // ROLE_ADMIN và ROLE_ASSISTANT vào được trang quản trị: chưa đăng nhập → /login, vai trò khác → trang chủ.
    if (access === "login") return <Navigate to="/login" replace/>;
    if (access === "denied") return <Navigate to="/" replace/>;
    // Đang hỏi get-profile (F5): chờ, chưa đẩy đi đâu.
    if (access === "checking") return null;
    if (access === "error") return <AuthCheckError/>;
    if (access === "assistant" && isAdminOnlyPath(pathname)) return <Navigate to="/dashboard" replace/>;

    return (
        <>
        <AppBackground url={backgroundUrl}/>
        <DashboardShell
            hasBackground={Boolean(backgroundUrl)}
            frameUrl={frameUrl}
            items={items}
            avatar={avatar}
            userName={userName}
            onOpenAccount={() => setOpenAccount(true)}
            onOpenTheme={() => setOpenTheme(true)}
            onOpenMenu={() => setOpenMenu(true)}
        >
            <Outlet/>
            <ModalMenuHeader isOpen={openAccount} onClose={() => setOpenAccount(false)} avatar={avatar}
                             fullName={userName} frameUrl={frameUrl}/>
            <ModalSelectTheme isOpen={openTheme} onClose={() => setOpenTheme(false)}/>
            <SidebarDashboardMobile isOpen={openMenu} onClose={() => setOpenMenu(false)} items={items}/>
        </DashboardShell>
        </>
    );
}

export default LayoutDashboard;
