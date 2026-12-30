import React from "react";
import {useNavigate} from "react-router-dom";
import {Button, Modal, ThemePicker} from "../../ui";
import {useAuth} from "../../core/contexts/AuthContext";

/**
 * Chọn màu nhấn: áp dụng ngay khi bấm (lưu vào localStorage "appTheme" qua ThemeProvider).
 * Người đã đăng nhập có thêm lối vào trang "Giao diện của tôi" (ảnh đại diện, ảnh nền).
 */
export const ModalSelectTheme = ({isOpen, onClose}) => {
    const {status} = useAuth();
    const navigate = useNavigate();

    const openAppearance = () => {
        onClose();
        navigate("/me/appearance");
    };

    return (
        <Modal open={isOpen} onClose={onClose} title="Chủ đề">
            <p className="m-0 mb-4 text-sm text-muted">Chọn màu nhấn cho giao diện. Thay đổi được áp dụng ngay.</p>
            <ThemePicker/>
            <div className="mt-5 border-t border-line pt-4">
                {status === "authenticated" ? (
                    <Button variant="soft" className="w-full" onClick={openAppearance}>
                        Ảnh đại diện và ảnh nền của tôi
                    </Button>
                ) : (
                    <p className="m-0 text-sm text-muted">Đăng nhập để đặt ảnh đại diện và ảnh nền riêng.</p>
                )}
            </div>
        </Modal>
    );
};
