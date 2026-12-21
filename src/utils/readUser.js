/** Đọc user đã lưu; dữ liệu hỏng hoặc không phải object → null (không làm vỡ trang). */
export const readUser = () => {
    try {
        const user = JSON.parse(localStorage.getItem("user"));
        return user && typeof user === "object" ? user : null;
    } catch (e) {
        return null;
    }
};
