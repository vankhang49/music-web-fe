import axiosClient from "../../utils/axiosClient";

/** Thêm bài từ kho nhạc (cần đăng nhập), trả SongDTO. Lỗi thì ném ra để giao diện báo theo mã HTTP. */
export const addTrack = async (itunesTrackId) => {
    const response = await axiosClient.post(`catalog/tracks/${itunesTrackId}`);
    return response.data;
};

/** Danh sách bài đã chặn (admin/trợ lý). Lỗi thì ném ra. */
export const getBlocked = async () => {
    const response = await axiosClient.get("catalog/blocked");
    return response.data;
};

/** Bỏ chặn một bài; 404 = bài không bị chặn. */
export const unblock = async (itunesTrackId) => {
    await axiosClient.delete(`catalog/blocked/${itunesTrackId}`);
};
