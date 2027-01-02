import axios from "axios";
import axiosClient from "../../utils/axiosClient";
import {authApiUrl} from "../../utils/authApiUrl";

const BASE_URL = process.env.REACT_APP_API_URL;

export const getAllPlaylist = async (playlistName, page) => {
    try {
        const temp
            = await axios.get(`${BASE_URL}/api/public/playlists/getAllWithPage?playlistName=${playlistName}&page=${page-1}`);
        console.log(temp.data);
        return temp.data;
    } catch (e) {
        console.log(e)
        return [];
    }
}
export const getAllPlaylistUser = async () => {
    try {
        const temp
            = await axios.get(`${BASE_URL}/api/public/playlists/getAll`);
        console.log(temp.data);
        return temp.data;
    } catch (e) {
        console.log(e)
        return [];
    }
}
export const savePlaylistAuth = async (data) => {
    try {
        // Chủ playlist là người đang đăng nhập (BE lấy theo phiên).
        const response = await axiosClient.post(`playlists`, data);
        return response.data;
    }
    catch (e){
        console.error("Error saving PlaylistUser:", e);
        throw new Error("Không thể thêm mới");
    }
};
export const savePlaylistUser = async (data) => {
    try {
        // Đường dẫn public nhưng máy chủ cần đăng nhập: gửi qua axiosClient để có header Bearer + cookie.
        // Chủ playlist là người đang đăng nhập (BE lấy theo phiên, bỏ qua ?userId).
        const response = await axiosClient.post(`${authApiUrl()}/api/public/playlists`, data);
        return response.data;
    }
    catch (e){
        console.error("Error saving PlaylistUser:", e);
        throw new Error("Không thể thêm mới");
    }
};
export const removePlaylistById = async (playlistId) => {
    try {
        const response = await axiosClient.put(`playlists/remove/${playlistId}`);
        return response.data;
    } catch (error) {
        console.log(error + " error");
        return null;
    }
};
export const getPlaylistById = async (playlistId) => {
    try {
        const response = await axios.get(`${BASE_URL}/api/public/playlists/${playlistId}`);
        console.log(response.data);
        return response.data;
    } catch (e) {
        console.log(e)
        return {}
    }
}

export const updatePlaylist = async (playlist) => {
    try {
        const response = await axiosClient.put(`playlists/update/${playlist.playlistId}`, playlist);
        return response.data;
    } catch (e) {
        console.log(e)
        return {};
    }
}

// Máy chủ để bài hát trong songOfPlaylist (null khi rỗng); giao diện dùng songs như album.
const withSongs = (playlist) => ({...playlist, songs: playlist.songOfPlaylist || []});

/** Playlist của người đang đăng nhập, mới nhất trước. Các hàm dưới đây ném lỗi để nơi gọi báo cho người dùng. */
export const getMyPlaylists = async () => {
    const response = await axiosClient.get("playlists/mine");
    return response.data.map(withSongs);
};

/** null nếu không tìm thấy hoặc không tải được. */
export const getPlaylist = async (playlistId) => {
    const playlist = await getPlaylistById(playlistId);
    return playlist?.playlistId != null ? withSongs(playlist) : null;
};

/** false: bài đã có sẵn trong playlist. */
export const addSongToPlaylist = async (playlistId, songId) => {
    const response = await axiosClient.post(`playlists/${playlistId}/songs/${songId}`);
    return response.data.added;
};

export const removeSongFromPlaylist = async (playlistId, songId) => {
    await axiosClient.delete(`playlists/${playlistId}/songs/${songId}`);
};

export const deletePlaylist = async (playlistId) => {
    await axiosClient.put(`playlists/remove/${playlistId}`);
};
