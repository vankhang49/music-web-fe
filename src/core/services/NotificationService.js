import axiosClient from "../../utils/axiosClient";
import {readUser} from "../../utils/readUser";

export const getAllNotifications = async (roleId) => {
    try {
        const user = readUser();
        const userId = user.userId;
        console.log(userId)
        const temp = await axiosClient.get(`/notifications/list?roleId=${roleId}&userId=${userId}`);
        return temp.data;
    } catch (e) {
        console.log(e);
        return [];
    }
}

export const updateMarkAllRead = async () => {
    try {
        const user = readUser();
        const userId = user.userId;
        console.log(userId)
        const temp = await axiosClient.patch(`/notifications/markAllAsRead?userId=${userId}`);
        console.log(temp)
        return temp;
    } catch (e) {
        console.log(e);
        return [];
    }
}