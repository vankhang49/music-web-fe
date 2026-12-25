jest.mock("axios", () => ({ post: jest.fn(() => Promise.resolve({ data: {} })), get: jest.fn(), defaults: {} }));
jest.mock("../../../utils/axiosClient", () => ({ __esModule: true, default: { post: jest.fn(() => Promise.resolve({ data: {} })), get: jest.fn(), put: jest.fn() } }));
jest.mock("react-toastify", () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

describe("logout", () => {
  const OLD = process.env.REACT_APP_API_URL;
  let axiosClient;
  let service;
  beforeAll(() => {
    process.env.REACT_APP_API_URL = "http://api.example.test";
    jest.isolateModules(() => {
      axiosClient = require("../../../utils/axiosClient").default;
      service = require("../AuthenticationService");
    });
  });
  afterAll(() => {
    process.env.REACT_APP_API_URL = OLD;
  });

  test("gửi qua axiosClient (baseURL REACT_APP_API_URL/api/auth, có Bearer), không còn localhost cứng", async () => {
    localStorage.setItem("user", JSON.stringify({ userId: 7 }));
    jest.spyOn(console, "error").mockImplementation(() => {}); // jsdom không hỗ trợ điều hướng location.href
    await service.logout();
    expect(axiosClient.post).toHaveBeenCalledWith("logout?userId=7");
    expect(localStorage.getItem("user")).toBeNull();
  });

  test("user hỏng trong localStorage: logout vẫn xoá và không ném lỗi; isAuthenticated = false", async () => {
    localStorage.setItem("user", "{hỏng");
    jest.spyOn(console, "error").mockImplementation(() => {});
    expect(service.isAuthenticated()).toBe(false);
    await expect(service.logout()).resolves.toBeUndefined();
    expect(localStorage.getItem("user")).toBeNull();
    localStorage.setItem("user", "null");
    expect(service.isAuthenticated()).toBe(false);
    localStorage.setItem("user", JSON.stringify({ token: "t" }));
    expect(service.isAuthenticated()).toBe(false);
  });

  test("isAuthenticated dựa vào userId (kể cả 0, kể cả user cũ còn token)", () => {
    for (const user of [{ userId: 7 }, { userId: 0 }, { userId: 7, token: "cũ" }]) {
      localStorage.setItem("user", JSON.stringify(user));
      expect(service.isAuthenticated()).toBe(true);
    }
    localStorage.setItem("user", JSON.stringify({ userId: null }));
    expect(service.isAuthenticated()).toBe(false);
  });

  test("đổi mật khẩu gọi update-password/{userId} của user đang đăng nhập", async () => {
    localStorage.setItem("user", JSON.stringify({ userId: 7 }));
    localStorage.setItem("id", "999");
    jest.spyOn(console, "log").mockImplementation(() => {});
    axiosClient.put.mockResolvedValue({ data: "ok" });
    await expect(service.updatePasswordUser({ newPassword: "x" })).resolves.toBe("ok");
    expect(axiosClient.put).toHaveBeenCalledWith("update-password/7", { newPassword: "x" });
  });

  test("đổi mật khẩu khi chưa đăng nhập: ném lỗi rõ ràng, không gọi API", async () => {
    localStorage.clear();
    axiosClient.put.mockClear();
    await expect(service.updatePasswordUser({})).rejects.toThrow("Bạn chưa đăng nhập, không thể đổi mật khẩu");
    expect(axiosClient.put).not.toHaveBeenCalled();
  });

  test("getRoles: lỗi request được ném ra (khác với danh sách rỗng)", async () => {
    axiosClient.get.mockRejectedValueOnce(new Error("500"));
    await expect(service.getRoles()).rejects.toThrow("500");
    axiosClient.get.mockResolvedValueOnce({ data: [] });
    await expect(service.getRoles()).resolves.toEqual([]);
  });
});
