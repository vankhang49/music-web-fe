import axiosClient from "../../utils/axiosClient";

// Gói giao diện sự kiện (chỉ admin). Các hàm ném lỗi (body BE: {message}) để giao diện báo cho người dùng.

export const listEvents = async () => (await axiosClient.get("admin/events")).data;

export const createEvent = async (body) => (await axiosClient.post("admin/events", body)).data;

export const updateEvent = async (eventId, body) => (await axiosClient.put(`admin/events/${eventId}`, body)).data;

export const deleteEvent = async (eventId) => {
    await axiosClient.delete(`admin/events/${eventId}`);
};

/** slot: "background" | "frame". Trả {url}. */
export const uploadEventImage = async (eventId, slot, file) => {
    const form = new FormData();
    form.append("file", file);
    return (await axiosClient.post(`admin/events/${eventId}/${slot}`, form)).data;
};

export const setEventImageLink = async (eventId, slot, url) =>
    (await axiosClient.put(`admin/events/${eventId}/${slot}`, {url})).data;

/** BE chỉ gỡ được khung; ảnh nền chỉ thay được. */
export const removeEventFrame = async (eventId) => {
    await axiosClient.delete(`admin/events/${eventId}/frame`);
};
