import {onResponseError} from "../axiosClient";
import {__resetAuthForTests, clearAuth, getAuthState, setAuthenticated, setAuthError} from "../../core/auth/authStore";
import {toast} from "react-toastify";

jest.mock("react-toastify", () => ({toast: {warning: jest.fn(), error: jest.fn()}}));
// axios là ESM, jest của CRA không dịch được: giả axios.create và giữ lại các interceptor.
jest.mock("axios", () => {
  const handlers = {request: [], response: []};
  const instance = {
    handlers,
    interceptors: {
      request: {use: (ok, bad) => handlers.request.push({fulfilled: ok, rejected: bad})},
      response: {use: (ok, bad) => handlers.response.push({fulfilled: ok, rejected: bad})},
    },
  };
  return {__esModule: true, default: {create: () => instance}};
});
const axiosInstance = () => require("axios").default.create();

const err = (status, url) => ({response: {status}, config: {url}});
const login = (userId = 1) => setAuthenticated({userId, fullName: "A", avatar: null, email: null, roles: []});

beforeEach(() => {
  __resetAuthForTests();
  localStorage.clear();
  toast.warning.mockClear();
});

describe("onResponseError", () => {
  test("401 khi đang đăng nhập → clear() trong bộ nhớ, báo hết phiên, chuyển /login", async () => {
    login();
    const redirect = jest.fn();
    await expect(onResponseError(err(401, "songs"), redirect)).rejects.toBeTruthy();
    expect(getAuthState()).toStrictEqual({status: "guest", user: null});
    expect(toast.warning).toHaveBeenCalledWith("Phiên đăng nhập đã hết, vui lòng đăng nhập lại");
    expect(redirect).toHaveBeenCalledWith("/login?reason=expired");
  });

  test.each(["guest", "loading", "error"])("401 khi trạng thái %s → không làm gì", async (status) => {
    if (status === "guest") clearAuth();
    if (status === "error") setAuthError();
    const redirect = jest.fn();
    await expect(onResponseError(err(401, "songs"), redirect)).rejects.toBeTruthy();
    expect(getAuthState().status).toBe(status);
    expect(redirect).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  test("không dựa vào localStorage.user (bản cũ) để quyết định hết phiên", async () => {
    localStorage.setItem("user", JSON.stringify({userId: 1}));
    const redirect = jest.fn();
    await expect(onResponseError(err(401, "songs"), redirect)).rejects.toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });

  test.each(["authenticate", "http://api.test/api/auth/authenticate", "register", "oauth2-login", "get-profile", "logout"])(
    "401 từ request đăng nhập/hồ sơ/đăng xuất (%s) → giữ nguyên", async (url) => {
      login();
      const redirect = jest.fn();
      await expect(onResponseError(err(401, url), redirect)).rejects.toBeTruthy();
      expect(getAuthState().status).toBe("authenticated");
      expect(redirect).not.toHaveBeenCalled();
    });

  test("403 → không xoá user, không chuyển trang", async () => {
    login();
    const redirect = jest.fn();
    await expect(onResponseError(err(403, "songs"), redirect)).rejects.toBeTruthy();
    expect(getAuthState().status).toBe("authenticated");
    expect(redirect).not.toHaveBeenCalled();
  });
});

test("interceptor phản hồi của axiosClient dùng onResponseError", async () => {
  login();
  const assign = jest.fn();
  delete window.location;
  window.location = {pathname: "/library", assign};
  await expect(axiosInstance().handlers.response[0].rejected(err(401, "favorites"))).rejects.toBeTruthy();
  expect(assign).toHaveBeenCalledWith("/login?reason=expired");
});

describe("request interceptor", () => {
  const run = (config) => axiosInstance().handlers.request[0].fulfilled(config);

  // BE chỉ dùng header Userid để XOÁ refresh token mới nhất khi thiếu cookie rft, không cần cho xác thực.
  test("luôn gửi header Bearer, không gửi header userId kể cả khi đã đăng nhập", () => {
    login(5);
    const c = run({headers: {}});
    expect(c.headers.Authorization).toBe("Bearer");
    expect(c.headers.userId).toBeUndefined();
    expect(c.headers.Userid).toBeUndefined();
  });

  test("chưa đăng nhập không ném lỗi, không đọc localStorage.user cũ", () => {
    localStorage.setItem("user", JSON.stringify({userId: 9}));
    const c = run({headers: {}});
    expect(c.headers.Authorization).toBe("Bearer");
    expect(c.headers.userId).toBeUndefined();
  });
});
