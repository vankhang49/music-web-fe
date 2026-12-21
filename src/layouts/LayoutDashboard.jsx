import {Navigate, Outlet, useLocation} from "react-router-dom";
import React, {useMemo, useState} from "react";
import {Button, DashboardShell} from "../ui";
import {navigationDashboardItems1} from "../data";
import {SidebarDashboardMobile} from "../components/SideBar/SidebarDashboardMobile";
import {ModalMenuHeader} from "../components/Modal/ModalMenuHeader";
import {ModalSelectTheme} from "../components/Modal/ModalSelectTheme";
import {isAdminOnlyPath, useAdminAccessState} from "../utils/useAdminAccess";
import {readUser} from "../utils/readUser";

// Các trang tạo/sửa thuộc cùng mục với trang danh sách.
const MATCH = {
    dashboard: {exact: true},
    songs: {match: ['/dashboard/songs', '/dashboard/song-create', '/dashboard/song-update/:id']},
    artists: {match: ['/dashboard/artists', '/dashboard/artist-create', '/dashboard/artist-update/:id']},
    albums: {match: ['/dashboard/albums', '/dashboard/album-create', '/dashboard/album-update/:id']},
};

const DEFAULT_AVATAR = 'https://img.icons8.com/nolan/64/1A6DFF/C822FF/user-default.png';

function LayoutDashboard() {
    const [openMenu, setOpenMenu] = useState(false);
    const [openAccount, setOpenAccount] = useState(false);
    const [openTheme, setOpenTheme] = useState(false);
    const user = readUser();
    const avatar = (user && user.avatar) || DEFAULT_AVATAR;

    const {pathname} = useLocation();
    const {access, retry} = useAdminAccessState();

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
    if (access === "checking") return null;
    if (access === "error") {
        return (
            <div role="alert" className="mx-auto mt-24 flex max-w-sm flex-col items-center gap-4 p-6 text-center text-ink">
                <p className="m-0">Không kiểm tra được quyền truy cập. Vui lòng thử lại.</p>
                <Button onClick={retry}>Thử lại</Button>
            </div>
        );
    }
    if (access === "assistant" && isAdminOnlyPath(pathname)) return <Navigate to="/dashboard" replace/>;

    return (
        <DashboardShell
            items={items}
            avatar={avatar}
            onOpenAccount={() => setOpenAccount(true)}
            onOpenTheme={() => setOpenTheme(true)}
            onOpenMenu={() => setOpenMenu(true)}
        >
            <Outlet/>
            <ModalMenuHeader isOpen={openAccount} onClose={() => setOpenAccount(false)} avatar={avatar}
                             fullName={(user && user.fullName) || ''}/>
            <ModalSelectTheme isOpen={openTheme} onClose={() => setOpenTheme(false)}/>
            <SidebarDashboardMobile isOpen={openMenu} onClose={() => setOpenMenu(false)} items={items}/>
        </DashboardShell>
    );
}

export default LayoutDashboard;
