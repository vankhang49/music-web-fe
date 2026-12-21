jest.mock("axios", () => ({ post: jest.fn(() => Promise.resolve({ data: {} })), get: jest.fn(), defaults: {} }));
jest.mock("../../../utils/axiosClient", () => ({}));
jest.mock("react-toastify", () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

describe("logout", () => {
  const OLD = process.env.REACT_APP_API_URL;
  let axios;
  let service;
  beforeAll(() => {
    process.env.REACT_APP_API_URL = "http://api.example.test";
    jest.isolateModules(() => {
      axios = require("axios");
      service = require("../AuthenticationService");
    });
  });
  afterAll(() => {
    process.env.REACT_APP_API_URL = OLD;
  });

  test("gửi tới REACT_APP_API_URL, không có khoảng trắng hay localhost cứng", async () => {
    localStorage.setItem("user", JSON.stringify({ userId: 7 }));
    jest.spyOn(console, "error").mockImplementation(() => {}); // jsdom không hỗ trợ điều hướng location.href
    await service.logout();
    expect(axios.post).toHaveBeenCalledWith("http://api.example.test/api/auth/logout?userId=7");
    expect(localStorage.getItem("user")).toBeNull();
  });
});
