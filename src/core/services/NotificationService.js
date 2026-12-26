import axiosClient from "../../utils/axiosClient";
import {readUser} from "../../utils/readUser";

export const getAllNotifications = async (roleId) => {
    try {
        if (!readUser()) return [];
        // BE lấy người dùng theo phiên; chỉ hỏi khi đã đăng nhập.
        const temp = await axiosClient.get(`/notifications/list?roleId=${roleId}`);
        return temp.data;
    } catch (e) {
        console.log(e);
        return [];
    }
}

export const updateMarkAllRead = async () => {
    try {
        if (!readUser()) return [];
        const temp = await axiosClient.patch(`/notifications/markAllAsRead`);
        console.log(temp)
        return temp;
    } catch (e) {
        console.log(e);
        return [];
    }
}