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

