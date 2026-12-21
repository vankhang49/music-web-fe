import {renderHook, waitFor} from "@testing-library/react";
import * as authenticationService from "../../core/services/AuthenticationService";
import {useAdminAccess} from "../useAdminAccess";

jest.mock("../../core/services/AuthenticationService", () => ({isAdmin: jest.fn()}));

beforeEach(() => {
  localStorage.clear();
  authenticationService.isAdmin.mockReset();
});

test("chưa đăng nhập → login", () => {
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("login");
  expect(authenticationService.isAdmin).not.toHaveBeenCalled();
});

test("user lưu kèm ROLE_ADMIN → allowed, không hỏi máy chủ", () => {
  localStorage.setItem("user", JSON.stringify({userId: 1, roles: [{roleName: "ROLE_ADMIN"}]}));
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("allowed");
  expect(authenticationService.isAdmin).not.toHaveBeenCalled();
});

test("user không kèm vai trò → hỏi máy chủ; admin → allowed", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  authenticationService.isAdmin.mockResolvedValue(true);
  const {result} = renderHook(() => useAdminAccess());
  expect(result.current).toBe("checking");
  await waitFor(() => expect(result.current).toBe("allowed"));
});

test("máy chủ nói không phải admin → denied", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1, roles: [{roleName: "ROLE_LISTENER"}]}));
  authenticationService.isAdmin.mockResolvedValue(false);
  const {result} = renderHook(() => useAdminAccess());
  await waitFor(() => expect(result.current).toBe("denied"));
});

test("hỏi vai trò lỗi → denied", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  authenticationService.isAdmin.mockRejectedValue(new Error("x"));
  const {result} = renderHook(() => useAdminAccess());
  await waitFor(() => expect(result.current).toBe("denied"));
});
