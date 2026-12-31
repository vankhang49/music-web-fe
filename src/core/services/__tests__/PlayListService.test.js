jest.mock("axios", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock("../../../utils/axiosClient", () => ({
  __esModule: true,
  default: { post: jest.fn(() => Promise.resolve({ data: "ok" })), put: jest.fn(() => Promise.resolve({ data: "ok" })) },
}));

let axios;
let axiosClient;
let service;
beforeAll(() => {
  process.env.REACT_APP_API_URL = "http://api.example.test";
  jest.isolateModules(() => {
    axios = require("axios").default;
    axiosClient = require("../../../utils/axiosClient").default;
    service = require("../PlayListService");
  });
});

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
  axiosClient.post.mockResolvedValue({ data: "ok" });
  axiosClient.put.mockResolvedValue({ data: "ok" });
});

test("savePlaylistUser gửi qua axiosClient (có Bearer), giữ URL public và payload, không kèm ?userId (BE lấy theo phiên)", async () => {
  const data = { playlistName: "Danh sách" };
  await service.savePlaylistUser(data);
  expect(axiosClient.post).toHaveBeenCalledWith("http://api.example.test/api/public/playlists", data);
  expect(axios.post).not.toHaveBeenCalled();
});

test("savePlaylistAuth / removePlaylistById / updatePlaylist dùng axiosClient", async () => {
  await service.savePlaylistAuth({ playlistName: "x" });
  expect(axiosClient.post).toHaveBeenCalledWith("playlists", { playlistName: "x" });
  await service.removePlaylistById(9);
  expect(axiosClient.put).toHaveBeenCalledWith("playlists/remove/9");
  await service.updatePlaylist({ playlistId: 8 });
  expect(axiosClient.put).toHaveBeenCalledWith("playlists/update/8", { playlistId: 8 });
  expect(axios.post).not.toHaveBeenCalled();
  expect(axios.put).not.toHaveBeenCalled();
});
