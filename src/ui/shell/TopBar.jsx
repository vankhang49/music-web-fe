import React from "react";
import { IoMenu, IoNotificationsOutline, IoSearch } from "react-icons/io5";
import { cn } from "../cn";
import { SearchInput } from "../form/Input";
import { IconButton } from "../primitives/Button";
import { ModeToggle } from "../theme/ThemePicker";
import { Logo } from "./Logo";

function BellButton({ count = 0, onClick, className }) {
  return (
    <span className="relative inline-flex">
      <IconButton label={count > 0 ? `Thông báo (${count} chưa đọc)` : "Thông báo"} size={48} onClick={onClick} className={className}>
        <IoNotificationsOutline size={20} aria-hidden="true" />
      </IconButton>
      {count > 0 && (
        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-acc px-1 text-[11px] font-bold text-on-acc">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </span>
  );
}

/**
 * Thanh trên vùng chính.
 * - desktop: ô tìm kiếm (mở ModalSearch, gõ chữ đầu tiên thì mang theo) + chuông.
 * - compact (dưới 1024px): logo, nút tìm kiếm, chuông, sáng/tối, mục khác.
 */
export function TopBar({ compact = false, translucent = false, onOpenSearch, onOpenNotifications, notificationCount = 0, onOpenMenu, className }) {
  const open = (q = "") => onOpenSearch && onOpenSearch(q);

  if (compact) {
    return (
      <header
        className={cn(
          "sticky top-0 z-30 flex items-center gap-2 px-4 py-2.5",
          translucent ? "bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur" : "bg-bg",
          className
        )}
      >
        <Logo size={44} />
        <div className="flex-1" />
        <IconButton label="Tìm kiếm" size={44} onClick={() => open("")}>
          <IoSearch size={19} aria-hidden="true" />
        </IconButton>
        <BellButton count={notificationCount} onClick={onOpenNotifications} />
        <ModeToggle size={44} />
        {onOpenMenu && (
          <IconButton label="Mục khác" size={44} onClick={onOpenMenu}>
            <IoMenu size={19} aria-hidden="true" />
          </IconButton>
        )}
      </header>
    );
  }

  return (
    <header className={cn("flex h-[52px] flex-none items-center gap-3.5", className)}>
      <div className="flex-1" />
      <SearchInput
        aria-label="Tìm kiếm"
        readOnly
        value=""
        wrapperClassName="w-[340px] max-w-full cursor-text"
        className="cursor-text"
        onClick={() => open("")}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            open("");
          } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            open(e.key);
          }
        }}
      />
      <BellButton count={notificationCount} onClick={onOpenNotifications} className="bg-card" />
    </header>
  );
}
