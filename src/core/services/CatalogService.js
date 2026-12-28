import axiosClient from "../../utils/axiosClient";

/** Thêm bài từ kho nhạc (cần đăng nhập), trả SongDTO. Lỗi thì ném ra để giao diện báo theo mã HTTP. */
export const addTrack = async (itunesTrackId) => {
    const response = await axiosClient.post(`catalog/tracks/${itunesTrackId}`);
    return response.data;
};
