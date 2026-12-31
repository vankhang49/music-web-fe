import React from "react";
import { Link, matchPath, useLocation } from "react-router-dom";
import { IoColorPaletteOutline, IoMenu } from "react-icons/io5";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";
import { Avatar } from "../primitives/Misc";
import { useMediaQuery } from "../hooks/useBreakpoint";
import { ModeToggle } from "../theme/ThemePicker";
import { Logo } from "./Logo";

export const DASHBOARD_DESKTOP_QUERY = "(min-width: 1024px)";

/** Mục đang chọn: `item.match` (mảng mẫu đường dẫn) hoặc `item.link`; `item.exact` thì không khớp đường dẫn con. */
export function isDashboardItemActive(item, pathname) {
  const paths = item.match || [item.link];
  return paths.some((p) => p && matchPath({ path: p, end: Boolean(item.exact) }, pathname) !== null);
}

const railItem = "flex h-11 w-11 items-center justify-center rounded-full text-muted no-underline transition-colors hover:text-ink";

/**
 * Khung trang quản trị: rail gọn bên trái (từ 1024px) và vùng nội dung.
 * Không kính mờ, không ảnh nền mờ, không CutFrame. Không nhập mã của ứng dụng:
 * mục điều hướng và người dùng được truyền qua props.
 * `items`: [{ id, label, link, icon, match?, exact? }].
 */
export function DashboardShell({ children, items = [], avatar, userName, frameUrl, hasBackground = false, onOpenAccount, onOpenTheme, onOpenMenu, className }) {
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery(DASHBOARD_DESKTOP_QUERY);

  return (
    <div data-shell={isDesktop ? "dashboard-desktop" : "dashboard-mobile"} className={cn("flex text-ink", !hasBackground && "bg-bg", isDesktop ? "fixed inset-0 gap-5 p-5" : "min-h-screen flex-col", className)}>
      {isDesktop ? (
        <aside className="flex w-[76px] flex-none flex-col items-center gap-4">
          <Logo size={56} />
          <nav aria-label="Quản trị" className="mt-2 flex w-[60px] flex-col items-center gap-1.5 rounded-full bg-soft py-2.5">
            {items.map((item) => {
              const active = isDashboardItemActive(item, pathname);
              return (
                <Link
                  key={item.id}
                  to={item.link}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(railItem, active && "bg-card text-acc-text shadow-[0_4px_14px_rgba(0,0,0,.08)] hover:text-acc-text")}
                >
                  {item.icon}
                </Link>
              );
            })}
          </nav>
          <div className="flex-1" />
          <div className="flex w-[60px] flex-col items-center gap-1.5 rounded-full bg-soft py-2">
            <ModeToggle size={44} className="bg-transparent text-muted hover:text-ink" />
            {onOpenTheme && (
              <IconButton label="Chủ đề" title="Chủ đề" size={44} className="bg-transparent text-muted hover:text-ink" onClick={onOpenTheme}>
                <IoColorPaletteOutline size={19} aria-hidden="true" />
              </IconButton>
            )}
          </div>
          <IconButton label="Tài khoản" title="Tài khoản" size={52} onClick={onOpenAccount} className="overflow-hidden">
            <Avatar src={avatar} name={userName} size={52} frameUrl={frameUrl} />
          </IconButton>
        </aside>
      ) : (
        <header className="sticky top-0 z-30 flex items-center gap-2 bg-bg px-4 py-2.5">
          <IconButton label="Mở menu quản trị" size={44} onClick={onOpenMenu}>
            <IoMenu size={20} aria-hidden="true" />
          </IconButton>
          <Logo size={44} />
          <div className="flex-1" />
          <ModeToggle size={44} />
          <IconButton label="Tài khoản" size={44} onClick={onOpenAccount} className="overflow-hidden">
            <Avatar src={avatar} name={userName} size={44} frameUrl={frameUrl} />
          </IconButton>
        </header>
      )}
      <main className={cn("min-w-0 flex-1", isDesktop ? "overflow-y-auto overflow-x-hidden rounded-card" : "pb-8")}>{children}</main>
    </div>
  );
}
