import axios from "axios";
import axiosClient from "../../../utils/axiosClient";
import {searchCatalog} from "../SearchService";
import {addTrack, getBlocked, unblock} from "../CatalogService";

jest.mock("axios", () => ({__esModule: true, default: {get: jest.fn()}}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {get: jest.fn(), post: jest.fn(), delete: jest.fn()}}));

beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

test("searchCatalog gửi keyword dạng tham số và trả mảng", async () => {
    axios.get.mockResolvedValue({data: [{itunesTrackId: 1}]});
    await expect(searchCatalog("a & b")).resolves.toEqual([{itunesTrackId: 1}]);
    expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/api\/public\/search\/catalog$/), {params: {keyword: "a & b"}});
});

test("searchCatalog lỗi hoặc trả sai dạng thì là []", async () => {
    axios.get.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce({data: {}});
    await expect(searchCatalog("ab")).resolves.toEqual([]);
    await expect(searchCatalog("ab")).resolves.toEqual([]);
});

test("addTrack POST qua axiosClient, trả SongDTO, lỗi thì ném ra", async () => {
    axiosClient.post.mockResolvedValueOnce({data: {songId: 3}});
    await expect(addTrack(42)).resolves.toEqual({songId: 3});
    expect(axiosClient.post).toHaveBeenCalledWith("catalog/tracks/42");
    const error = {response: {status: 429}};
    axiosClient.post.mockRejectedValueOnce(error);
    await expect(addTrack(42)).rejects.toBe(error);
});

test("getBlocked GET qua axiosClient, trả mảng, lỗi thì ném ra", async () => {
    axiosClient.get.mockResolvedValueOnce({data: [{itunesTrackId: 1}]});
    await expect(getBlocked()).resolves.toEqual([{itunesTrackId: 1}]);
    expect(axiosClient.get).toHaveBeenCalledWith("catalog/blocked");
    const error = {response: {status: 500}};
    axiosClient.get.mockRejectedValueOnce(error);
    await expect(getBlocked()).rejects.toBe(error);
});

test("unblock DELETE qua axiosClient, lỗi thì ném ra", async () => {
    axiosClient.delete.mockResolvedValueOnce({status: 204});
    await unblock("123");
    expect(axiosClient.delete).toHaveBeenCalledWith("catalog/blocked/123");
    const error = {response: {status: 404}};
    axiosClient.delete.mockRejectedValueOnce(error);
    await expect(unblock("123")).rejects.toBe(error);
});
