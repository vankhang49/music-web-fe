import {renderHook, waitFor} from "@testing-library/react";
import * as authenticationService from "../../core/services/AuthenticationService";
import {accessFromRoles, isAdminOnlyPath, useAdminAccess} from "../useAdminAccess";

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

test("hỏi vai trò lỗi → denied", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  authenticationService.getRoles.mockRejectedValue(new Error("x"));
  const {result} = renderHook(() => useAdminAccess());
  await waitFor(() => expect(result.current).toBe("denied"));
});
