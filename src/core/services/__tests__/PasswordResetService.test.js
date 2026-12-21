import axios from "axios";

jest.mock("axios", () => ({__esModule: true, default: {post: jest.fn()}}));

let service;
beforeAll(() => {
    process.env.REACT_APP_API_URL = "http://api.example.test";
    jest.isolateModules(() => {
        service = require("../PasswordResetService");
    });
});

test("request/confirm gọi endpoint công khai", async () => {
    axios.post.mockResolvedValue({data: {message: "ok"}});
    await expect(service.requestPasswordReset("a@example.test")).resolves.toEqual({message: "ok"});
    expect(axios.post.mock.calls[0][0]).toBe("http://api.example.test/api/public/password-reset/request");
    expect(axios.post.mock.calls[0][1]).toEqual({email: "a@example.test"});
    await service.confirmPasswordReset({email: "a@example.test", code: "123456", newPassword: "Abcdef1@", confirmPassword: "Abcdef1@"});
    expect(axios.post.mock.calls[1][0]).toBe("http://api.example.test/api/public/password-reset/confirm");
});

test.each([[400, "Mã không hợp lệ hoặc đã hết hạn."], [429, "Bạn thao tác quá nhiều lần, vui lòng thử lại sau."], [503, "Chức năng quên mật khẩu chưa được cấu hình gửi email."]])(
    "lỗi %i ném {status, message}", async (status, message) => {
        axios.post.mockRejectedValue({response: {status, data: {message}}});
        await expect(service.requestPasswordReset("a@example.test")).rejects.toMatchObject({status, message});
    });

test("lỗi mạng", async () => {
    axios.post.mockRejectedValue(new Error("Network Error"));
    await expect(service.requestPasswordReset("a@example.test")).rejects.toMatchObject({status: 0});
});

test("có status nhưng thân không phải JSON → báo mã lỗi, không báo mất kết nối", async () => {
    axios.post.mockRejectedValue({response: {status: 502, data: "<html>Bad Gateway</html>"}});
    await expect(service.requestPasswordReset("a@example.test")).rejects.toMatchObject({
        status: 502, message: "Có lỗi xảy ra (mã 502). Vui lòng thử lại.",
    });
    axios.post.mockRejectedValue({response: {status: 500}});
    await expect(service.requestPasswordReset("a@example.test")).rejects.toMatchObject({status: 500, message: expect.stringContaining("mã 500")});
});

test("lỗi mạng (status 0) vẫn báo không kết nối được máy chủ", async () => {
    axios.post.mockRejectedValue(new Error("Network Error"));
    await expect(service.requestPasswordReset("a@example.test")).rejects.toMatchObject({status: 0, message: expect.stringContaining("Không kết nối được máy chủ")});
});
