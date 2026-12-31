import {__resetAuthForTests, setAuthenticated} from "../../auth/authStore";

jest.mock("axios", () => ({__esModule: true, default: {get: jest.fn()}}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {post: jest.fn(), delete: jest.fn()}}));

const axiosClient = require("../../../utils/axiosClient").default;
const service = require("../CommentService");

beforeEach(() => {
    __resetAuthForTests();
    axiosClient.post.mockResolvedValue({data: {}});
    axiosClient.delete.mockResolvedValue({data: {}});
    jest.spyOn(console, "log").mockImplementation(() => {});
});

const login = () => setAuthenticated({userId: 7, fullName: "A", avatar: null, email: null, roles: []});

test("bình luận: giữ userId trên path (BE vẫn cần), lấy từ bộ nhớ", async () => {
    login();
    await service.saveComment({content: "x"});
    expect(axiosClient.post).toHaveBeenCalledWith("comments/user/7", {content: "x"});
});

test.each([
    ["likeComment", "post", "comments/5/like"],
    ["dislikeComment", "post", "comments/5/dislike"],
    ["hahaComment", "post", "comments/5/haha"],
    ["wowComment", "post", "comments/5/wow"],
    ["heartComment", "post", "comments/5/heart"],
    ["removeEmotionComment", "delete", "comments/5/remove-emotion"],
])("%s không kèm ?userId (BE lấy theo phiên)", async (fn, method, url) => {
    login();
    await service[fn](5);
    expect(axiosClient[method]).toHaveBeenCalledWith(url);
});

test.each(["saveComment", "likeComment", "dislikeComment", "hahaComment", "wowComment", "heartComment", "removeEmotionComment"])(
    "%s khi là khách/đang tải: báo 'Vui lòng đăng nhập', không gọi API, không TypeError", async (fn) => {
        const error = await service[fn](5).catch((e) => e);
        expect(error).toBeInstanceOf(Error);
        expect(error.code).toBe(service.LOGIN_REQUIRED);
        expect(error.message).toBe("Vui lòng đăng nhập");
        expect(axiosClient.post).not.toHaveBeenCalled();
        expect(axiosClient.delete).not.toHaveBeenCalled();
    });

test("lỗi mạng (không có response) vẫn ném Error, không TypeError", async () => {
    login();
    axiosClient.post.mockRejectedValueOnce(Object.assign(new Error("Network Error"), {code: "ERR_NETWORK"}));
    const error = await service.likeComment(5).catch((e) => e);
    expect(error.message).toBe("Network Error");
});
