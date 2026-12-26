import {__resetAuthForTests, setAuthenticated} from "../../auth/authStore";

jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {get: jest.fn(), patch: jest.fn()}}));

const axiosClient = require("../../../utils/axiosClient").default;
const service = require("../NotificationService");

beforeEach(() => {
    __resetAuthForTests();
    axiosClient.get.mockResolvedValue({data: [{id: 1}]});
    axiosClient.patch.mockResolvedValue({data: {}});
    jest.spyOn(console, "log").mockImplementation(() => {});
});

test("đã đăng nhập: không kèm userId (BE lấy theo phiên)", async () => {
    setAuthenticated({userId: 7, fullName: "A", avatar: null, email: null, roles: []});
    await expect(service.getAllNotifications(3)).resolves.toEqual([{id: 1}]);
    expect(axiosClient.get).toHaveBeenCalledWith("/notifications/list?roleId=3");
    await service.updateMarkAllRead();
    expect(axiosClient.patch).toHaveBeenCalledWith("/notifications/markAllAsRead");
});

test("khách: không gọi API", async () => {
    await expect(service.getAllNotifications(3)).resolves.toEqual([]);
    await service.updateMarkAllRead();
    expect(axiosClient.get).not.toHaveBeenCalled();
    expect(axiosClient.patch).not.toHaveBeenCalled();
});
