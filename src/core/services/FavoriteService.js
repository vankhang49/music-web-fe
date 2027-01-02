import axiosClient from "../../utils/axiosClient";

// Chỉ gửi phần máy chủ cần (title bắt buộc theo kiểm tra của BE), không gửi cả bài. Lỗi thì ném ra.
const songBody = ({songId, title}) => ({songId, title});

export const addFavoriteSong = async (song) => {
    await axiosClient.post(`favorites/song`, songBody(song));
}

export const removeFavoriteSong = async (song) => {
    await axiosClient.delete(`favorites/song`, {data: songBody(song)});
}

// Của người đang đăng nhập. BE trả 404 khi chưa có mục nào.
const favoriteIds = async (path, idKey) => {
    try {
        const response = await axiosClient.get(`${path}?size=1000`);
        return (response.data?.content || []).map((item) => item[idKey]);
    } catch (e) {
        if (e?.response?.status === 404) return [];
        throw e;
    }
}

export const getFavoriteSongIds = () => favoriteIds("songs/favorites", "songId");

export const getFavoriteAlbumIds = () => favoriteIds("albums/favorites", "albumId");

const albumBody = ({albumId, title}) => ({albumId, title});

export const addFavoriteAlbum = async (album) => {
    await axiosClient.post(`favorites/album`, albumBody(album));
}

export const removeFavoriteAlbum = async (album) => {
    await axiosClient.delete(`favorites/album`, {data: albumBody(album)});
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
