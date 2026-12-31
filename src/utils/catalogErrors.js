/** Câu báo khi thêm bài từ kho nhạc lỗi, theo mã HTTP (dùng chung ô tìm kiếm và Dashboard). */
export const LOGIN_MESSAGE = "Đăng nhập để nghe bài này";
export const PLAY_FAILED_MESSAGE = "Không phát được bài này, thử lại sau";

const ADD_ERRORS = {
    401: LOGIN_MESSAGE,
    404: "Chưa tìm được bản phát cho bài này",
    429: "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai",
};

export const addTrackErrorMessage = (error) => ADD_ERRORS[error?.response?.status] || PLAY_FAILED_MESSAGE;
