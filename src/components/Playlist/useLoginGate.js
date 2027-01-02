import {toast} from "react-toastify";
import {useAuth} from "../../core/contexts/AuthContext";

/** Trả hàm lấy userId; chưa đăng nhập thì nhắc và trả null. */
export function useLoginGate() {
    const {status, user} = useAuth();
    return () => {
        if (status === "authenticated") return user.userId;
        toast.info(status === "guest" ? "Đăng nhập để tạo và dùng playlist" : "Chưa kiểm tra được đăng nhập, thử lại sau");
        return null;
    };
}
