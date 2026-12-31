import React from "react";
import { Slide, ToastContainer } from "react-toastify";
import { IoAlert, IoCheckmark, IoClose, IoMusicalNotes, IoWarningOutline } from "react-icons/io5";

const ICON = { success: IoCheckmark, error: IoAlert, warning: IoWarningOutline };

/** Biểu tượng tròn bên trái: màu nhấn của bộ màu đang chọn, lỗi/cảnh báo có màu riêng (xem toast.css). */
const ToastIcon = ({ type }) => {
  const Icon = ICON[type] || IoMusicalNotes;
  return (
    <span className="app-toast-icon" data-type={type}>
      <Icon size={20} aria-hidden="true" />
    </span>
  );
};

const CloseToast = ({ closeToast }) => (
  <button type="button" aria-label="Đóng thông báo" className="app-toast-close" onClick={closeToast}>
    <IoClose size={18} aria-hidden="true" />
  </button>
);

/** Nơi hiện mọi toast của trang: thẻ bo tròn theo bộ màu, nằm giữa phía trên trình phát. */
export const AppToasts = () => (
  <ToastContainer
    position="bottom-center"
    autoClose={3000}
    limit={3}
    transition={Slide}
    icon={ToastIcon}
    closeButton={CloseToast}
    toastClassName="app-toast"
    bodyClassName="app-toast-body"
    progressClassName="app-toast-progress"
  />
);
