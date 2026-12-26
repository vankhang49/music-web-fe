// isolateModules tạo bản module riêng: lấy authStore trong cùng lần nạp với service.
let store;
jest.mock("axios", () => ({ post: jest.fn(() => Promise.resolve({ data: {} })), get: jest.fn(), defaults: {} }));
jest.mock("../../../utils/axiosClient", () => ({ __esModule: true, default: { post: jest.fn(() => Promise.resolve({ data: {} })), get: jest.fn(), put: jest.fn() } }));
jest.mock("react-toastify", () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

const login = (userId) => store.setAuthenticated({ userId, fullName: "A", avatar: null, email: null, roles: [] });

describe("AuthenticationService (thông tin đăng nhập trong bộ nhớ)", () => {
  const OLD = process.env.REACT_APP_API_URL;
  let axiosClient;
  let service;
  beforeAll(() => {
    process.env.REACT_APP_API_URL = "http://api.example.test";
    jest.isolateModules(() => {
      axiosClient = require("../../../utils/axiosClient").default;
      service = require("../AuthenticationService");
      store = require("../../auth/authStore");
    });
  });
  afterAll(() => {
    process.env.REACT_APP_API_URL = OLD;
  });
  beforeEach(() => {
    store.__resetAuthForTests();
    localStorage.clear();
    axiosClient.post.mockClear();
    axiosClient.put.mockClear();
    axiosClient.get.mockReset();
  });

  test("logout gửi qua axiosClient với userId trong bộ nhớ rồi clear()", async () => {
    login(7);
    jest.spyOn(console, "error").mockImplementation(() => {}); // jsdom không hỗ trợ điều hướng location.href
    await service.logout();
    expect(axiosClient.post).toHaveBeenCalledWith("logout?userId=7");
    expect(store.getAuthState()).toStrictEqual({ status: "guest", user: null });
  });

  test("logout khi là khách: không gọi API, không ném lỗi", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("user", JSON.stringify({ userId: 7 }));
    await expect(service.logout()).resolves.toBeUndefined();
    expect(axiosClient.post).not.toHaveBeenCalled();
  });

  test("isAuthenticated theo trạng thái trong bộ nhớ, bỏ qua localStorage.user cũ", () => {
    localStorage.setItem("user", JSON.stringify({ userId: 7, token: "cũ" }));
    expect(service.isAuthenticated()).toBe(false);
    login(0);
    expect(service.isAuthenticated()).toBe(true);
  });

  test("đổi mật khẩu gọi update-password/{userId} của user đang đăng nhập", async () => {
    login(7);
    localStorage.setItem("user", JSON.stringify({ userId: 999 }));
    jest.spyOn(console, "log").mockImplementation(() => {});
    axiosClient.put.mockResolvedValue({ data: "ok" });
    await expect(service.updatePasswordUser({ newPassword: "x" })).resolves.toBe("ok");
    expect(axiosClient.put).toHaveBeenCalledWith("update-password/7", { newPassword: "x" });
  });

  test("đổi mật khẩu khi chưa đăng nhập: ném lỗi rõ ràng, không gọi API", async () => {
    await expect(service.updatePasswordUser({})).rejects.toThrow("Bạn chưa đăng nhập, không thể đổi mật khẩu");
    expect(axiosClient.put).not.toHaveBeenCalled();
  });

  test("getProfile trả body của get-profile, lỗi thì ném ra (để phân biệt 401 và lỗi mạng)", async () => {
    axiosClient.get.mockResolvedValueOnce({ data: { userId: 7 } });
    await expect(service.getProfile()).resolves.toEqual({ userId: 7 });
    expect(axiosClient.get).toHaveBeenCalledWith("get-profile");
    axiosClient.get.mockRejectedValueOnce(new Error("401"));
    await expect(service.getProfile()).rejects.toThrow("401");
  });

  test("không còn gọi /api/auth/user-role", () => {
    expect(service.getRoles).toBeUndefined();
  });
});
