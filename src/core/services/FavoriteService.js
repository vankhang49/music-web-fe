import axiosClient from "../../utils/axiosClient";

export const addFavoriteSong = async (song) => {
    try {
        const response = await axiosClient.post(`favorites/song`,song);
        return response.data;
    } catch (e) {
        return [];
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
