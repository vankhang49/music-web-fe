import React from "react";
import {Modal, ThemePicker} from "../../ui";

/** Chọn màu nhấn: áp dụng ngay khi bấm (lưu vào localStorage "appTheme" qua ThemeProvider). */
export const ModalSelectTheme = ({isOpen, onClose}) => (
    <Modal open={isOpen} onClose={onClose} title="Chủ đề">
        <p className="m-0 mb-4 text-sm text-muted">Chọn màu nhấn cho giao diện. Thay đổi được áp dụng ngay.</p>
        <ThemePicker/>
    </Modal>
);
