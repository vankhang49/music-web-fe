import {onResponseError} from "../axiosClient";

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

beforeEach(() => localStorage.clear());

describe("onResponseError", () => {
  test("401 khi đang đăng nhập → xoá user, chuyển /login", async () => {
    localStorage.setItem("user", JSON.stringify({userId: 1}));
    const redirect = jest.fn();
    await expect(onResponseError(err(401, "songs"), redirect)).rejects.toBeTruthy();
    expect(localStorage.getItem("user")).toBeNull();
    expect(redirect).toHaveBeenCalledWith("/login");
  });

  test("401 khi chưa đăng nhập → không chuyển trang", async () => {
    const redirect = jest.fn();
    await expect(onResponseError(err(401, "songs"), redirect)).rejects.toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });

  test.each(["authenticate", "http://api.test/api/auth/authenticate", "register", "oauth2-login"])(
    "401 từ request đăng nhập (%s) → giữ nguyên", async (url) => {
      localStorage.setItem("user", JSON.stringify({userId: 1}));
      const redirect = jest.fn();
      await expect(onResponseError(err(401, url), redirect)).rejects.toBeTruthy();
      expect(localStorage.getItem("user")).not.toBeNull();
      expect(redirect).not.toHaveBeenCalled();
    });

  test("403 → không xoá user, không chuyển trang", async () => {
    localStorage.setItem("user", JSON.stringify({userId: 1}));
    const redirect = jest.fn();
    await expect(onResponseError(err(403, "songs"), redirect)).rejects.toBeTruthy();
    expect(localStorage.getItem("user")).not.toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });
});

test("interceptor phản hồi của axiosClient dùng onResponseError", async () => {
  localStorage.setItem("user", JSON.stringify({userId: 1}));
  const assign = jest.fn();
  delete window.location;
  window.location = {pathname: "/library", assign};
  await expect(axiosInstance().handlers.response[0].rejected(err(401, "favorites"))).rejects.toBeTruthy();
  expect(assign).toHaveBeenCalledWith("/login");
});

describe("request interceptor", () => {
  const run = (config) => axiosInstance().handlers.request[0].fulfilled(config);

  test("luôn gửi header Bearer và userId khi có user", () => {
    localStorage.setItem("user", JSON.stringify({userId: 5}));
    const c = run({headers: {}});
    expect(c.headers.Authorization).toBe("Bearer");
    expect(c.headers.userId).toBe(5);
  });

  test("chưa đăng nhập không ném lỗi", () => {
    const c = run({headers: {}});
    expect(c.headers.Authorization).toBe("Bearer");
    expect(c.headers.userId).toBeUndefined();
  });
});
