import React from 'react';
import {toast} from "react-toastify";
import {CiLogout} from "react-icons/ci";
import * as authenticationService from "../../core/services/AuthenticationService";
import {Avatar, Button, Modal} from "../../ui";

export const ModalMenuHeader = ({isOpen, onClose, avatar, fullName, frameUrl}) => {
    const handleLogout = async () => {
        // logout luôn xoá phiên trong bộ nhớ và về trang chủ, kể cả khi BE lỗi.
        authenticationService.logout().catch((e) => console.error(e));
        toast.success("Đăng xuất thành công");
    }

    return (
        <Modal open={isOpen} onClose={onClose} title="Tài khoản" className="max-w-sm">
            <div className="flex items-center gap-3">
                <Avatar src={avatar} name={fullName} size={50} alt="" frameUrl={frameUrl}/>
                <h4 className="m-0 text-base font-bold text-ink">{fullName}</h4>
            </div>
            <Button variant="soft" className="mt-6 w-full" icon={<CiLogout size={22}/>} onClick={handleLogout}>
                Đăng xuất
            </Button>
        </Modal>
    );
};
