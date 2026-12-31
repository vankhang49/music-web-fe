import axios from "axios";
import axiosClient from "../../../utils/axiosClient";
import * as service from "../AppearanceService";

jest.mock("axios", () => ({get: jest.fn()}));
jest.mock("../../../utils/axiosClient", () => ({
    __esModule: true,
    default: {get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn()},
}));

beforeEach(() => {
    ["get", "put", "post", "delete"].forEach((m) => axiosClient[m].mockResolvedValue({data: {url: "u"}}));
});

test("các đường dẫn /me đúng hợp đồng BE", async () => {
    await service.getMyAppearance();
    expect(axiosClient.get).toHaveBeenCalledWith("me/appearance");
    await service.saveMyAppearance({theme: "theme_1", mode: null, eventsEnabled: false});
    expect(axiosClient.put).toHaveBeenCalledWith("me/appearance", {theme: "theme_1", mode: null, eventsEnabled: false});
    const file = new File(["x"], "a.png", {type: "image/png"});
    expect(await service.uploadImage("avatar", file)).toEqual({url: "u"});
    const [url, form] = axiosClient.post.mock.calls[0];
    expect(url).toBe("me/avatar");
    expect(form.get("file")).toBe(file);
    await service.setImageLink("background", "https://x/a.jpg");
    expect(axiosClient.put).toHaveBeenLastCalledWith("me/background", {url: "https://x/a.jpg"});
    await service.removeImage("background");
    expect(axiosClient.delete).toHaveBeenCalledWith("me/background");
    await service.setEventDisabled(3, true);
    expect(axiosClient.put).toHaveBeenLastCalledWith("me/events/3", {disabled: true});
    await service.markEventSeen(3, {popup: true});
    expect(axiosClient.post).toHaveBeenLastCalledWith("me/events/3/seen", {popup: true, song: undefined});
});

test("lỗi của API /me được ném ra", async () => {
    axiosClient.put.mockRejectedValue(new Error("400"));
    await expect(service.setImageLink("avatar", "http://x")).rejects.toThrow("400");
});

test("getActiveEvent: 200 → dữ liệu; 204 hoặc lỗi → null", async () => {
    axios.get.mockResolvedValueOnce({status: 200, data: {eventId: 1}})
        .mockResolvedValueOnce({status: 204, data: ""})
        .mockRejectedValueOnce(new Error("mạng"));
    expect(await service.getActiveEvent()).toEqual({eventId: 1});
    expect(axios.get.mock.calls[0][0]).toMatch(/\/api\/public\/events\/active$/);
    expect(await service.getActiveEvent()).toBeNull();
    expect(await service.getActiveEvent()).toBeNull();
});
