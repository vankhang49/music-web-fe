import React from "react";
import { cn } from "../cn";
import { useMediaQuery } from "../hooks/useBreakpoint";
import { Rail } from "./Rail";
import { TopBar } from "./TopBar";
import { MobileTabBar } from "./MobileTabBar";

export const DESKTOP_QUERY = "(min-width: 1024px)";
export const WIDE_QUERY = "(min-width: 1280px)";

function Backdrop({ src }) {
  if (!src) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute -inset-[60px] bg-cover bg-center motion-safe:transition-[background-image] motion-safe:duration-700"
        style={{ backgroundImage: `url("${src}")`, filter: "blur(60px) saturate(1.2)", transform: "scale(1.1)" }}
      />
      <div className="absolute inset-0 bg-[rgba(255,248,240,.35)] dark:bg-[rgba(10,8,12,.55)]" />
    </div>
  );
}

/**
 * Khung ứng dụng.
 * - Từ 1024px: ảnh nền mờ, khung bo 44px; Rail 76px | vùng chính | cột phải 350px (`aside`, từ 1280px).
 *   Trình phát là thanh dưới cùng của vùng chính.
 * - `hasBackground`: đã có ảnh nền (AppBackground) thì khung để trong suốt, bỏ ảnh nền mờ.
 * - Dưới 1024px: TopBar thu gọn, MobileTabBar, trình phát nổi phía trên thanh tab.
 *
 * `renderPlayer(variant)` được gọi đúng MỘT lần ở cùng một vị trí trong cây cho mọi cỡ màn hình,
 * nên thẻ <audio> bên trong không bị mount lại khi đổi breakpoint.
 */
export function AppShell({
  children,
  aside,
  renderPlayer,
  showPlayer = true,
  backdropSrc,
  onOpenAccount,
  onOpenTheme,
  onOpenMenu,
  onOpenSearch,
  onOpenNotifications,
  notificationCount,
  avatar,
  userName,
  frameUrl,
  hasBackground = false,
  accountLoading = false,
  isAdmin,
  accountActive,
  mainRef,
}) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const isWide = useMediaQuery(WIDE_QUERY);
  const showAside = Boolean(isDesktop && isWide && aside);

  return (
    <div data-shell={isDesktop ? "desktop" : "mobile"} className={cn("text-ink", !hasBackground && "bg-bg", isDesktop ? "fixed inset-0 overflow-hidden" : "relative min-h-screen")}>
      {isDesktop && !hasBackground && <Backdrop src={backdropSrc} />}
      <div
        className={cn(
          isDesktop
            ? "absolute inset-5 flex gap-5 rounded-[44px] p-5"
            : "flex flex-col",
          isDesktop && !hasBackground && "bg-bg shadow-[0_30px_80px_rgba(40,20,10,.25)]"
        )}
      >
        {isDesktop && (
          <Rail onOpenAccount={onOpenAccount} onOpenTheme={onOpenTheme} onOpenMenu={onOpenMenu} avatar={avatar} userName={userName} frameUrl={frameUrl} accountLoading={accountLoading} isAdmin={isAdmin} />
        )}
        <div className={cn("flex min-w-0 flex-col", isDesktop && "flex-1 gap-4")}>
          <TopBar
            compact={!isDesktop}
            translucent={hasBackground}
            onOpenSearch={onOpenSearch}
            onOpenNotifications={onOpenNotifications}
            notificationCount={notificationCount}
            onOpenMenu={onOpenMenu}
          />
          <main
            ref={mainRef}
            className={cn(
              "min-w-0",
              isDesktop ? "min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-card" : "overflow-x-clip",
              !isDesktop && (showPlayer ? "pb-[170px]" : "pb-[100px]")
            )}
          >
            {children}
          </main>
          <div
            data-player-slot=""
            className={cn(
              !showPlayer && "hidden",
              isDesktop ? "flex-none" : "fixed bottom-[90px] left-3.5 right-3.5 z-40"
            )}
          >
            {renderPlayer ? renderPlayer(isDesktop ? "bar" : "floating") : null}
          </div>
        </div>
        {showAside ? <aside className="flex w-[350px] flex-none flex-col gap-4 overflow-y-auto">{aside}</aside> : null}
      </div>
      {!isDesktop && <MobileTabBar onOpenAccount={onOpenAccount} accountActive={accountActive} />}
    </div>
  );
}
