import axiosClient from "../../utils/axiosClient";

// Lỗi ném ra có dạng { status, message }, message lấy từ BE để hiển thị thẳng cho người dùng.
const unwrap = async (request) => {
    try {
        const response = await request;
        return response.data;
    } catch (e) {
        throw {
            status: e.response?.status,
            message: e.response?.data?.message || "Không gọi được máy chủ, thử lại sau",
        };
    }
};

export const previewYouTube = (url) => unwrap(axiosClient.post(`import/youtube/preview`, {url}));

/** `page` bắt đầu từ 0. */
export const searchJamendo = (q, page) => unwrap(axiosClient.get(`import/jamendo/search`, {params: {q, page}}));

export const importJamendo = (trackIds, genreIds) => unwrap(axiosClient.post(`import/jamendo`, {trackIds, genreIds}));
