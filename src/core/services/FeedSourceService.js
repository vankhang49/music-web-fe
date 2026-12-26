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

export const list = () => unwrap(axiosClient.get(`feed-sources`));

export const create = ({url, genreId}) => unwrap(axiosClient.post(`feed-sources`, {url, genreId}));

/** Trường không gửi (hoặc null) thì BE giữ nguyên. */
export const update = (id, {enabled, genreId}) => unwrap(axiosClient.patch(`feed-sources/${id}`, {enabled, genreId}));

export const remove = (id) => unwrap(axiosClient.delete(`feed-sources/${id}`));

export const sync = () => unwrap(axiosClient.post(`feed-sources/sync`));

export const status = () => unwrap(axiosClient.get(`feed-sources/sync/status`));
