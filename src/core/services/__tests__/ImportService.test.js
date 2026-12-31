jest.mock("../../../utils/axiosClient", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const axiosClient = require("../../../utils/axiosClient").default;
const service = require("../ImportService");

const httpError = (status, data) => Object.assign(new Error("http"), { response: { status, data } });

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
  axiosClient.get.mockResolvedValue({ data: ["kết quả"] });
  axiosClient.post.mockResolvedValue({ data: { ok: true } });
});

test("previewYouTube gửi POST {url} và trả dữ liệu", async () => {
  await expect(service.previewYouTube("https://youtu.be/AAAAAAAAAAA")).resolves.toEqual({ ok: true });
  expect(axiosClient.post).toHaveBeenCalledWith("import/youtube/preview", { url: "https://youtu.be/AAAAAAAAAAA" });
});

test("searchJamendo gửi GET q và page", async () => {
  await expect(service.searchJamendo("thử & thử", 2)).resolves.toEqual(["kết quả"]);
  expect(axiosClient.get).toHaveBeenCalledWith("import/jamendo/search", { params: { q: "thử & thử", page: 2 } });
});

test("importJamendo gửi POST trackIds và genreIds", async () => {
  await expect(service.importJamendo(["j1", "j2"], [1])).resolves.toEqual({ ok: true });
  expect(axiosClient.post).toHaveBeenCalledWith("import/jamendo", { trackIds: ["j1", "j2"], genreIds: [1] });
});

test("lỗi 422 được ném thành { status, message } lấy từ BE", async () => {
  axiosClient.post.mockRejectedValue(httpError(422, { message: "Video bị chặn ở Việt Nam" }));
  await expect(service.previewYouTube("x")).rejects.toEqual({ status: 422, message: "Video bị chặn ở Việt Nam" });
  await expect(service.importJamendo(["j1"], [])).rejects.toEqual({ status: 422, message: "Video bị chặn ở Việt Nam" });
});

test("lỗi không có message (mất mạng) vẫn có thông báo đọc được", async () => {
  axiosClient.get.mockRejectedValue(new Error("Network Error"));
  await expect(service.searchJamendo("a", 0)).rejects.toEqual({ status: undefined, message: "Không gọi được máy chủ, thử lại sau" });
});
