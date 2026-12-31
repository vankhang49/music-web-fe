import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, renderHook, act, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { usePlayerControls, AppShell, DashboardShell, Rail, MobileTabBar, NowPlaying, usePlayerSettings, ThemeProvider, IconButton } from "../index";

jest.mock("../../core/contexts/PlayMusicContext", () => ({ usePlayMusic: jest.fn() }));

const mk = (id) => ({ songId: id, title: `Bài ${id}`, songUrl: "", duration: 120, artists: [{ artistId: id, artistName: `Nghệ sĩ ${id}` }] });

function fakeContext(overrides = {}) {
  const ctx = {
    // bộ phát giả: đủ cho useAudioTime và usePlayerControls
    player: { kind: "audio", getCurrentTime: () => 50, getDuration: () => 0, seek: jest.fn(), on: () => () => {} },
    isPlayingSong: true,
    playSongList: [mk(1), mk(2), mk(3)],
    songIndexList: 0,
    toggleIsPlayingSong: jest.fn(),
    changeSongIndex: jest.fn(),
    ...overrides,
  };
  usePlayMusic.mockReturnValue(ctx);
  return ctx;
}

beforeEach(() => localStorage.clear());

describe("usePlayerControls", () => {
  test("next/prev tuần tự, vòng đầu-cuối", () => {
    const ctx = fakeContext({ songIndexList: 2 });
    const { result } = renderHook(() => usePlayerControls());
    act(() => result.current.next());
    expect(ctx.changeSongIndex).toHaveBeenLastCalledWith(0);
    act(() => result.current.prev());
    expect(ctx.changeSongIndex).toHaveBeenLastCalledWith(1);
  });

  test("next với danh sách 1 bài phát lại từ đầu", () => {
    const ctx = fakeContext({ playSongList: [mk(1)] });
    const { result } = renderHook(() => usePlayerControls());
    act(() => result.current.next());
    expect(ctx.player.seek).toHaveBeenCalledWith(0);
    expect(ctx.toggleIsPlayingSong).toHaveBeenCalledWith(true);
    expect(ctx.changeSongIndex).not.toHaveBeenCalled();
  });

  test("danh sách rỗng: không làm gì", () => {
    const ctx = fakeContext({ playSongList: [] });
    const { result } = renderHook(() => usePlayerControls());
    act(() => {
      result.current.next();
      result.current.prev();
      result.current.onEnded();
    });
    expect(ctx.changeSongIndex).not.toHaveBeenCalled();
  });

  test("hết bài cuối: lặp tắt → dừng; lặp tất cả → về 0; lặp một → giữ nguyên", () => {
    const ctx = fakeContext({ songIndexList: 2 });
    const { result } = renderHook(() => ({ c: usePlayerControls(), s: usePlayerSettings() }));
    act(() => result.current.c.onEnded());
    expect(ctx.toggleIsPlayingSong).toHaveBeenCalledWith(false);
    act(() => result.current.s.setLoop(2));
    act(() => result.current.c.onEnded());
    expect(ctx.changeSongIndex).toHaveBeenLastCalledWith(0);
    ctx.changeSongIndex.mockClear();
    act(() => result.current.s.setLoop(1));
    act(() => result.current.c.onEnded());
    expect(ctx.changeSongIndex).not.toHaveBeenCalled();
  });

  test("hết bài giữa danh sách → bài kế", () => {
    const ctx = fakeContext({ songIndexList: 0 });
    const { result } = renderHook(() => usePlayerControls());
    act(() => result.current.onEnded());
    expect(ctx.changeSongIndex).toHaveBeenLastCalledWith(1);
  });
});

describe("Rail", () => {
  test("mục trang hiện tại có aria-current=page", () => {
    fakeContext();
    render(
      <MemoryRouter initialEntries={["/m-chart"]}>
        <ThemeProvider>
        <Rail onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "BXH" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current");
  });

  test("Mới phát hành sáng cho mọi /new-release/*; admin thấy lối vào quản trị", () => {
    render(
      <MemoryRouter initialEntries={["/new-release/album"]}>
        <ThemeProvider>
        <Rail isAdmin onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Mới phát hành" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Quản trị" })).toHaveAttribute("href", "/dashboard");
  });

  test("không phải admin: không có lối vào quản trị; avatar gọi onOpenAccount", () => {
    const onOpenAccount = jest.fn();
    render(
      <MemoryRouter>
        <ThemeProvider>
        <Rail onOpenAccount={onOpenAccount} onOpenTheme={() => {}} />
      </ThemeProvider>
      </MemoryRouter>
    );
    expect(screen.queryByRole("link", { name: "Quản trị" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tài khoản" }));
    expect(onOpenAccount).toHaveBeenCalled();
  });
});

test("Rail: đã đăng nhập mà không có ảnh → chữ cái đầu trong nút Tài khoản", () => {
  render(
    <MemoryRouter>
      <ThemeProvider>
        <Rail userName="Nguyễn Văn An" onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Tài khoản" }).textContent).toBe("NA");
});

test("MobileTabBar: 3 liên kết + nút Tài khoản, mục hiện tại aria-current", () => {
  const onOpenAccount = jest.fn();
  render(
    <MemoryRouter initialEntries={["/library"]}>
      <MobileTabBar onOpenAccount={onOpenAccount} />
    </MemoryRouter>
  );
  const nav = screen.getByRole("navigation", { name: "Thanh tab" });
  expect(within(nav).getAllByRole("link")).toHaveLength(3);
  expect(screen.getByRole("link", { name: "Thư viện" })).toHaveAttribute("aria-current", "page");
  fireEvent.click(screen.getByRole("button", { name: "Tài khoản" }));
  expect(onOpenAccount).toHaveBeenCalled();
});

describe("NowPlaying", () => {
  const renderNP = (props = {}) =>
    render(
      <MemoryRouter>
        <NowPlaying
          open
          onClose={props.onClose || (() => {})}
          panels={{ lyrics: <p>LỜI</p>, queue: <p>HÀNG CHỜ</p>, comments: <p>BÌNH LUẬN</p> }}
          {...props}
        />
      </MemoryRouter>
    );

  test("đúng 4 tab theo thứ tự, mặc định Lời bài hát", () => {
    fakeContext();
    renderNP();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Lời bài hát", "Tiếp theo", "Bình luận", "Nghệ sĩ"]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("LỜI");
  });

  test("chuyển tab hiển thị đúng nội dung; Nghệ sĩ là liên kết /artists/:artistName", () => {
    fakeContext();
    renderNP();
    fireEvent.click(screen.getByRole("tab", { name: "Tiếp theo" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("HÀNG CHỜ");
    fireEvent.click(screen.getByRole("tab", { name: "Nghệ sĩ" }));
    expect(screen.getByRole("link", { name: "Nghệ sĩ 1" })).toHaveAttribute("href", `/artists/${encodeURIComponent("Nghệ sĩ 1")}`);
  });

  test("defaultTab=queue mở thẳng tab Tiếp theo", () => {
    fakeContext();
    renderNP({ defaultTab: "queue" });
    expect(screen.getByRole("tab", { name: "Tiếp theo" })).toHaveAttribute("aria-selected", "true");
  });

  test("Thu nhỏ gọi onClose; nút phát/dừng ở góc gọi toggleIsPlayingSong", () => {
    const ctx = fakeContext();
    const onClose = jest.fn();
    renderNP({ onClose });
    fireEvent.click(screen.getByRole("button", { name: "Tạm dừng" }));
    expect(ctx.toggleIsPlayingSong).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Thu nhỏ" }));
    expect(onClose).toHaveBeenCalled();
  });

  test("bài sau trong NowPlaying dùng cùng logic usePlayerControls", () => {
    const ctx = fakeContext({ songIndexList: 1 });
    renderNP();
    fireEvent.click(screen.getByRole("button", { name: "Bài sau" }));
    expect(ctx.changeSongIndex).toHaveBeenLastCalledWith(2);
  });

  test("không có bài: không hiển thị", () => {
    fakeContext({ playSongList: [] });
    renderNP();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

test("IconButton không có viền mặc định của trình duyệt (border-0)", () => {
  render(<IconButton label="Thử"><span /></IconButton>);
  expect(screen.getByRole("button", { name: "Thử" }).className).toMatch(/\bborder-0\b/);
});

test("Rail: đang tải thông tin đăng nhập → khung chờ nhỏ ở nút Tài khoản", () => {
  const { rerender } = render(
    <MemoryRouter>
      <ThemeProvider>
        <Rail accountLoading onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
    </MemoryRouter>
  );
  const button = screen.getByRole("button", { name: "Tài khoản" });
  expect(button).toHaveAttribute("aria-busy", "true");
  expect(button.querySelector("[data-account-skeleton]")).not.toBeNull();
  expect(button.disabled).toBe(true);
  rerender(
    <MemoryRouter>
      <ThemeProvider>
        <Rail onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Tài khoản" })).not.toHaveAttribute("aria-busy");
  expect(screen.getByRole("button", { name: "Tài khoản" }).disabled).toBe(false);
  expect(document.querySelector("[data-account-skeleton]")).toBeNull();
});

test("Rail: frameUrl → khung chồng lên ảnh đại diện", () => {
  render(
    <MemoryRouter>
      <ThemeProvider>
        <Rail userName="An" avatar="a.png" frameUrl="https://x/frame.png" onOpenAccount={() => {}} onOpenTheme={() => {}} />
      </ThemeProvider>
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Tài khoản" }).querySelector("img[data-avatar-frame]")).toBeTruthy();
});

test.each([
  ["AppShell desktop", AppShell, true],
  ["AppShell mobile", AppShell, false],
  ["DashboardShell desktop", DashboardShell, true],
])("%s: có ảnh nền thì khung không tô nền đặc; không có thì giữ nguyên", (_, Shell, desktop) => {
  fakeContext();
  window.matchMedia = (q) => ({ matches: desktop && q === "(min-width: 1024px)", media: q, addEventListener() {}, removeEventListener() {} });
  const ui = (props) => (
    <MemoryRouter>
      <ThemeProvider>
        <Shell backdropSrc="b.jpg" {...props}><p>noi dung</p></Shell>
      </ThemeProvider>
    </MemoryRouter>
  );
  const { container, rerender } = render(ui({}));
  const root = () => container.querySelector("[data-shell]");
  expect(root().className).toMatch(/\bbg-bg\b/);
  rerender(ui({ hasBackground: true }));
  expect(root().className).not.toMatch(/\bbg-bg\b/);
  if (Shell === AppShell) {
    expect(root().firstChild.className).not.toMatch(/\bbg-bg\b/);
    expect(container.innerHTML).not.toContain("b.jpg");
  }
  delete window.matchMedia;
});

test("AppShell mobile: có ảnh nền thì TopBar mờ trong, không có thì nền đặc", () => {
  const ui = (props) => (
    <ThemeProvider>
      <MemoryRouter>
        <AppShell {...props}>nội dung</AppShell>
      </MemoryRouter>
    </ThemeProvider>
  );
  const { container, rerender } = render(ui({}));
  const header = () => container.querySelector("header");
  expect(header()).toHaveClass("bg-bg");
  expect(header()).not.toHaveClass("backdrop-blur");
  rerender(ui({ hasBackground: true }));
  expect(header()).toHaveClass("bg-[color-mix(in_srgb,var(--bg)_80%,transparent)]", "backdrop-blur");
  expect(header()).not.toHaveClass("bg-bg");
});
