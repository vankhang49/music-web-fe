import React from "react";
import { Link, useLocation } from "react-router-dom";
import { IoColorPaletteOutline, IoGridOutline, IoMenu, IoPerson } from "react-icons/io5";
import { railNavItems } from "../../data";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";
import { Avatar } from "../primitives/Misc";
import { ModeToggle } from "../theme/ThemePicker";
import { Logo } from "./Logo";
import { isNavActive } from "./nav";

const railItem = "flex h-11 w-11 items-center justify-center rounded-full text-muted no-underline transition-colors hover:text-ink";

/**
 * Rail dọc bên trái (desktop, từ 1024px).
 * Trên: logo + 5 mục điều hướng. Dưới: sáng/tối, chủ đề, mục khác, quản trị (admin), avatar.
 */
export function Rail({ items = railNavItems, onOpenAccount, onOpenTheme, onOpenMenu, avatar, userName, isAdmin = false, className }) {
  const { pathname } = useLocation();
  return (
    <div className={cn("flex w-[76px] flex-none flex-col items-center gap-4", className)}>
      <Logo size={56} />
      <nav aria-label="Điều hướng chính" className="mt-2 flex w-[60px] flex-col items-center gap-1.5 rounded-full bg-soft py-2.5">
        {items.map((item) => {
          const active = isNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.link}
              aria-label={item.label}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(railItem, active && "bg-card text-acc-text shadow-[0_4px_14px_rgba(0,0,0,.08)] hover:text-acc-text")}
            >
              <Icon size={20} aria-hidden="true" />
            </Link>
          );
        })}
      </nav>
      <div className="flex-1" />
      <div className="flex w-[60px] flex-col items-center gap-1.5 rounded-full bg-soft py-2">
        <ModeToggle size={44} className="bg-transparent text-muted hover:text-ink" />
        <IconButton label="Chủ đề" title="Chủ đề" size={44} className="bg-transparent text-muted hover:text-ink" onClick={onOpenTheme}>
          <IoColorPaletteOutline size={19} aria-hidden="true" />
        </IconButton>
        {onOpenMenu && (
          <IconButton label="Mục khác" title="Mục khác" size={44} className="bg-transparent text-muted hover:text-ink" onClick={onOpenMenu}>
            <IoMenu size={19} aria-hidden="true" />
          </IconButton>
        )}
        {isAdmin && (
          <IconButton as={Link} to="/dashboard" label="Quản trị" title="Quản trị" size={44} className="bg-transparent text-muted no-underline hover:text-ink">
            <IoGridOutline size={19} aria-hidden="true" />
          </IconButton>
        )}
      </div>
      <AccountButton avatar={avatar} userName={userName} onClick={onOpenAccount} size={52} />
    </div>
  );
}

/** Nút tài khoản: ảnh đại diện hoặc chữ cái đầu khi biết người dùng; chưa đăng nhập thì biểu tượng người. */
export function AccountButton({ avatar, userName, onClick, size = 52, className }) {
  return (
    <IconButton label="Tài khoản" title="Tài khoản" size={size} onClick={onClick} className={cn("overflow-hidden text-muted", className)}>
      {avatar || userName ? <Avatar src={avatar} name={userName} size={size} /> : <IoPerson size={size * 0.42} aria-hidden="true" />}
    </IconButton>
  );
}
