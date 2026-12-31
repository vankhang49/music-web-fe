// import axiosInstance from "../../utils/axiosClient";
import axios from "axios";
import axiosClient from "../../utils/axiosClient";
import {readUser} from "../../utils/readUser";

export const LOGIN_REQUIRED = "LOGIN_REQUIRED";

/** userId của người đang đăng nhập; khách hoặc đang tải → lỗi "Vui lòng đăng nhập" (không gọi API). */
const requireUserId = () => {
    const userId = readUser()?.userId;
    if (userId === undefined || userId === null) {
        throw Object.assign(new Error("Vui lòng đăng nhập"), {code: LOGIN_REQUIRED});
    }
    return userId;
};

// Lỗi từ BE: ném body (như trước); lỗi mạng/khác: ném chính lỗi đó.
const rethrow = (e) => {
    console.log(e);
    throw e?.response?.data ?? e;
};

const BASE_URL = process.env.REACT_APP_API_URL;

export const getAllCommentsBySongId = async (songId, size) => {
    try {
        const temp = await axios.get(`${BASE_URL}/api/public/comments/song/${songId}?size=${size}`);
        return temp.data;
    } catch (error) {
        console.log(error);
        return [];
    }
}

export const getAllRepliesByParentCommentId = async (parentCommentId, size) => {
    try {
        const temp = await axios.get(`${BASE_URL}/api/public/comments/replies/${parentCommentId}?size=${size}`);
        return temp.data;
    } catch (error) {
        console.log(error);
        return [];
    }
}

export const saveComment = async (comment) => {
    // BE vẫn cần userId trên path (nhưng lấy người viết theo phiên).
    const userId = requireUserId();
    try {
        await axiosClient.post(`comments/user/${userId}`, comment);
    } catch (e) {
        rethrow(e);
    }
}

// Cảm xúc: BE lấy người dùng theo phiên, không cần ?userId.
const emotion = (method, path) => async (commentId) => {
    requireUserId();
    try {
        await axiosClient[method](`comments/${commentId}/${path}`);
    } catch (e) {
        rethrow(e);
    }
};

export const likeComment = emotion("post", "like");
export const dislikeComment = emotion("post", "dislike");
export const hahaComment = emotion("post", "haha");
export const wowComment = emotion("post", "wow");
export const heartComment = emotion("post", "heart");
export const removeEmotionComment = emotion("delete", "remove-emotion");
