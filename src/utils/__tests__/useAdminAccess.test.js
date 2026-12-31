import {act, renderHook} from "@testing-library/react";
import {accessFromRoles, canAccessDashboard, isAdminOnlyPath, useAdminAccess} from "../useAdminAccess";
import {__resetAuthForTests, clearAuth, setAuthenticated, setAuthError} from "../../core/auth/authStore";

// Không gọi mạng: trạng thái đăng nhập được đặt thẳng vào bộ nhớ trong từng test.
jest.mock("../../core/services/AuthenticationService", () => ({getProfile: jest.fn(() => new Promise(() => {}))}));

// get-profile trả vai trò dạng chuỗi; vẫn nhận dạng {roleName} cũ.
const ADMIN = ["ROLE_ADMIN"];
const ASSISTANT = ["ROLE_ASSISTANT"];
const LISTENER = ["ROLE_LISTENER"];

const loginAs = (roles) => setAuthenticated({userId: 1, fullName: "A", avatar: null, email: null, roles});

beforeEach(() => __resetAuthForTests());

test("accessFromRoles (chuỗi và {roleName})", () => {
  expect(accessFromRoles(ADMIN)).toBe("admin");
  expect(accessFromRoles([...ASSISTANT, ...ADMIN])).toBe("admin");
  expect(accessFromRoles(ASSISTANT)).toBe("assistant");
  expect(accessFromRoles(LISTENER)).toBe("denied");
  expect(accessFromRoles(undefined)).toBe("denied");
  expect(accessFromRoles([{roleName: "ROLE_ADMIN"}])).toBe("admin");
  expect(accessFromRoles([{roleName: "ROLE_ASSISTANT"}])).toBe("assistant");
  expect(accessFromRoles([null, 3])).toBe("denied");
});

test("isAdminOnlyPath: cộng tác viên và danh sách phát", () => {
  expect(isAdminOnlyPath("/dashboard/collaborators")).toBe(true);
  expect(isAdminOnlyPath("/dashboard/collaborators/3")).toBe(true);
  expect(isAdminOnlyPath("/dashboard/playlists")).toBe(true);
  for (const p of ["/dashboard", "/dashboard/songs", "/dashboard/song-create", "/dashboard/albums", "/dashboard/artists", "/dashboard/playlistsx"]) {
    expect(isAdminOnlyPath(p)).toBe(false);
  }
});

test("đang tải thông tin đăng nhập → checking (chưa quyết định)", () => {
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("checking");
});

test("không kiểm tra được đăng nhập (5xx/mạng) → error, không phải login", () => {
  setAuthError();
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("error");
});

test("khách → login", () => {
  clearAuth();
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("login");
});

test.each([[ADMIN, "admin"], [ASSISTANT, "assistant"], [LISTENER, "denied"], [[], "denied"]])(
  "vai trò từ get-profile %j → %s", (roles, expected) => {
    loginAs(roles);
    const {result} = renderHook(() => useAdminAccess());
    expect(result.current).toBe(expected);
  });

test("cập nhật theo bộ nhớ: loading → admin → (clear) login", () => {
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("checking");
  act(() => loginAs(ADMIN));
  expect(result.current).toBe("admin");
  act(() => clearAuth());
  expect(result.current).toBe("login");
});

test("canAccessDashboard: admin và trợ lý vào được, vai trò khác thì không", () => {
  expect(canAccessDashboard(ADMIN)).toBe(true);
  expect(canAccessDashboard(ASSISTANT)).toBe(true);
  expect(canAccessDashboard(LISTENER)).toBe(false);
  expect(canAccessDashboard([])).toBe(false);
  expect(canAccessDashboard(undefined)).toBe(false);
});

test("isAdminOnlyPath không phân biệt hoa thường (như react-router)", () => {
  expect(isAdminOnlyPath("/Dashboard/Collaborators")).toBe(true);
  expect(isAdminOnlyPath("/DASHBOARD/PLAYLISTS/5")).toBe(true);
  expect(isAdminOnlyPath("/Dashboard/Songs")).toBe(false);
});

test("isAdminOnlyPath: trang gói sự kiện", () => {
  for (const p of ["/dashboard/events", "/dashboard/event-create", "/dashboard/event-update/5"]) {
    expect(isAdminOnlyPath(p)).toBe(true);
  }
});
