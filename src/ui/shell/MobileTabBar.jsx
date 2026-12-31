import React from "react";
import { Link, useLocation } from "react-router-dom";
import { IoPersonOutline } from "react-icons/io5";
import { mobileTabItems } from "../../data";
import { cn } from "../cn";
import { isNavActive } from "./nav";

const tab = "flex h-12 w-12 items-center justify-center rounded-full border-0 p-0 no-underline transition-colors";
const idle = "bg-transparent text-bg opacity-70 hover:opacity-100";
const on = "bg-acc text-on-acc";

/** Thanh tab dạng viên thuốc nền --ink dưới đáy màn hình (dưới 1024px). */
export function MobileTabBar({ items = mobileTabItems, onOpenAccount, accountActive = false, className }) {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Thanh tab"
      className={cn("fixed bottom-3.5 left-3.5 right-3.5 z-40 flex h-16 items-center justify-around rounded-full bg-ink px-2 shadow-[0_10px_30px_rgba(0,0,0,.18)]", className)}
    >
      {items.map((item) => {
        const active = isNavActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link key={item.id} to={item.link} aria-label={item.label} aria-current={active ? "page" : undefined} className={cn(tab, active ? on : idle)}>
            <Icon size={20} aria-hidden="true" />
          </Link>
        );
      })}
      <button type="button" aria-label="Tài khoản" onClick={onOpenAccount} className={cn(tab, "cursor-pointer", accountActive ? on : idle)}>
        <IoPersonOutline size={20} aria-hidden="true" />
      </button>
    </nav>
  );
}
