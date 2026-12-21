import {renderHook, waitFor} from "@testing-library/react";
import * as authenticationService from "../../core/services/AuthenticationService";
import {act} from "@testing-library/react";
import {accessFromRoles, canAccessDashboard, isAdminOnlyPath, useAdminAccess, useAdminAccessState} from "../useAdminAccess";

jest.mock("../../core/services/AuthenticationService", () => ({getRoles: jest.fn()}));

const ADMIN = [{roleName: "ROLE_ADMIN"}];
const ASSISTANT = [{roleName: "ROLE_ASSISTANT"}];
const LISTENER = [{roleName: "ROLE_LISTENER"}];

beforeEach(() => {
  localStorage.clear();
  authenticationService.getRoles.mockReset();
});

test("accessFromRoles", () => {
  expect(accessFromRoles(ADMIN)).toBe("admin");
  expect(accessFromRoles([...ASSISTANT, ...ADMIN])).toBe("admin");
  expect(accessFromRoles(ASSISTANT)).toBe("assistant");
  expect(accessFromRoles(LISTENER)).toBe("denied");
  expect(accessFromRoles(undefined)).toBe("denied");
});

test("isAdminOnlyPath: cộng tác viên và danh sách phát", () => {
  expect(isAdminOnlyPath("/dashboard/collaborators")).toBe(true);
  expect(isAdminOnlyPath("/dashboard/collaborators/3")).toBe(true);
  expect(isAdminOnlyPath("/dashboard/playlists")).toBe(true);
  for (const p of ["/dashboard", "/dashboard/songs", "/dashboard/song-create", "/dashboard/albums", "/dashboard/artists", "/dashboard/playlistsx"]) {
    expect(isAdminOnlyPath(p)).toBe(false);
  }
});

test("chưa đăng nhập → login", () => {
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("login");
  expect(authenticationService.getRoles).not.toHaveBeenCalled();
});

test.each([[ADMIN, "admin"], [ASSISTANT, "assistant"]])("user lưu kèm vai trò %j → %s, không hỏi máy chủ", (roles, expected) => {
  localStorage.setItem("user", JSON.stringify({userId: 1, roles}));
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe(expected);
  expect(authenticationService.getRoles).not.toHaveBeenCalled();
});

test.each([[ADMIN, "admin"], [ASSISTANT, "assistant"], [LISTENER, "denied"], [[], "denied"]])(
  "user không kèm vai trò quản trị → hỏi máy chủ; %j → %s", async (roles, expected) => {
    localStorage.setItem("user", JSON.stringify({userId: 1}));
    authenticationService.getRoles.mockResolvedValue(roles);
    const {result} = renderHook(() => useAdminAccess());
    expect(result.current).toBe("checking");
    await waitFor(() => expect(result.current).toBe(expected));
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

test("user lưu bị hỏng → coi như chưa đăng nhập, không ném lỗi", () => {
  localStorage.setItem("user", "{not json");
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("login");
});

test("hỏi vai trò lỗi (mạng/5xx) → error, không phải denied; thử lại thành công → quyền đúng", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  authenticationService.getRoles.mockRejectedValueOnce(new Error("500"));
  const {result} = renderHook(() => useAdminAccessState());
  await waitFor(() => expect(result.current.access).toBe("error"));
  authenticationService.getRoles.mockResolvedValueOnce(ADMIN);
  act(() => result.current.retry());
  expect(result.current.access).toBe("checking");
  await waitFor(() => expect(result.current.access).toBe("admin"));
  expect(authenticationService.getRoles).toHaveBeenCalledTimes(2);
});

test("hỏi vai trò thành công nhưng không có vai trò quản trị → denied", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  authenticationService.getRoles.mockResolvedValue([]);
  const {result} = renderHook(() => useAdminAccess());
  await waitFor(() => expect(result.current).toBe("denied"));
});
