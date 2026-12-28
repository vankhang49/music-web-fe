import axios from "axios";
import axiosClient from "../../utils/axiosClient";

const BASE_URL = process.env.REACT_APP_API_URL;

// Các hàm của /me ném lỗi (body BE: {message}) để giao diện báo cho người dùng.

export const getMyAppearance = async () => (await axiosClient.get("me/appearance")).data;

/** Trường null = giữ nguyên trên BE. */
export const saveMyAppearance = async ({theme, mode, eventsEnabled}) =>
    (await axiosClient.put("me/appearance", {theme, mode, eventsEnabled})).data;

/** kind: "avatar" | "background". Trả {url}. */
export const uploadImage = async (kind, file) => {
    const form = new FormData();
    form.append("file", file);
    return (await axiosClient.post(`me/${kind}`, form)).data;
};

export const setImageLink = async (kind, url) => (await axiosClient.put(`me/${kind}`, {url})).data;

export const removeImage = async (kind) => {
    await axiosClient.delete(`me/${kind}`);
};

export const setEventDisabled = async (eventId, disabled) => {
    await axiosClient.put(`me/events/${eventId}`, {disabled});
};

export const markEventSeen = async (eventId, {popup, song}) => {
    await axiosClient.post(`me/events/${eventId}/seen`, {popup, song});
};

/** Gói đang áp dụng (công khai). Không có (204) hoặc lỗi → null. */
export const getActiveEvent = async () => {
    try {
        const res = await axios.get(`${BASE_URL}/api/public/events/active`);
        return res.status === 200 && res.data?.eventId ? res.data : null;
    } catch (e) {
        console.log(e);
        return null;
    }
};
