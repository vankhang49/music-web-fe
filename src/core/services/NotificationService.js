import axiosClient from "../../utils/axiosClient";
import {readUser} from "../../utils/readUser";

export const getAllNotifications = async (roleId) => {
    try {
        const userId = readUser()?.userId;
        if (userId === undefined || userId === null) return [];
        const temp = await axiosClient.get(`/notifications/list?roleId=${roleId}&userId=${userId}`);
        return temp.data;
    } catch (e) {
        console.log(e);
        return [];
    }
}

export const updateMarkAllRead = async () => {
    try {
        const userId = readUser()?.userId;
        if (userId === undefined || userId === null) return [];
        const temp = await axiosClient.patch(`/notifications/markAllAsRead?userId=${userId}`);
        console.log(temp)
        return temp;
    } catch (e) {
        console.log(e);
        return [];
    }
}