import axiosClient from "../../utils/axiosClient";

// Chỉ gửi phần máy chủ cần (title bắt buộc theo kiểm tra của BE), không gửi cả bài. Lỗi thì ném ra.
const songBody = ({songId, title}) => ({songId, title});

export const addFavoriteSong = async (song) => {
    await axiosClient.post(`favorites/song`, songBody(song));
}

export const removeFavoriteSong = async (song) => {
    await axiosClient.delete(`favorites/song`, {data: songBody(song)});
}

/** songId các bài yêu thích của người đang đăng nhập. BE trả 404 khi chưa có bài nào. */
export const getFavoriteSongIds = async () => {
    try {
        const response = await axiosClient.get(`songs/favorites?size=1000`);
        return (response.data?.content || []).map((song) => song.songId);
    } catch (e) {
        if (e?.response?.status === 404) return [];
        throw e;
    }
}

export const addFavoriteAlbum = async (album) => {
    try {
        const response = await axiosClient.post(`favorites/album`,album);
        return response.data;
    } catch (e) {
        return [];
    }
}

export const addFavoriteArtist = async (artist) => {
    try {
        const response = await axiosClient.post(`favorites/artist`,artist);
        return response.data;
    } catch (e) {
        return [];
    }
}

export const addFavoritePlaylist = async (playlist) => {
    try {
        const response = await axiosClient.post(`favorites/playlist`,playlist);
        return response.data;
    } catch (e) {
        return [];
    }
}
