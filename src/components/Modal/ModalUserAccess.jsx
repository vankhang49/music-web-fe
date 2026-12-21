import React, { useState } from 'react';
import ModalMenuSigUp from './ModalMenuSign';
import * as userService from "../../core/services/AuthenticationService";
import {toast} from "react-toastify";
import {Button, Modal} from "../../ui";
import {readUser} from "../../utils/readUser";

export const ModalUserAccess = ({ isOpen, onClose }) => {
    const [isOpenModalMenu, setIsOpenModalMenu] = useState(false);
    const isAuthenticated = !!localStorage.getItem('user');
    const user = isAuthenticated ? readUser() : null;

    const handleModal = () => {
        onClose(); // Đóng Modal hiện tại
        setIsOpenModalMenu(true); // Mở ModalMenuSigUp
    };

    const handleLogout = async () => {
        try {
            await userService.logout();
            toast.success("Đăng xuất thành công!");
            localStorage.removeItem('user');
            onClose();
        } catch (e) {
            toast.error(e.message);
        }
    }

    return (
        <>
            <Modal open={isOpen} onClose={onClose} title="Tài khoản" className="max-w-sm">
                {!isAuthenticated ?
                    <div className="flex flex-col gap-3">
                        <Button onClick={handleModal}>Đăng ký</Button>
                        <Button variant="soft" onClick={handleModal}>Đăng nhập</Button>
                    </div>
                    :
                    <div className="flex flex-col gap-3">
                        {user?.fullName && <p className="m-0 text-center font-bold text-ink">{user.fullName}</p>}
                        <Button variant="soft" onClick={handleLogout}>Đăng xuất</Button>
                    </div>
                }
            </Modal>
            <ModalMenuSigUp isOpen={isOpenModalMenu} onClose={() => setIsOpenModalMenu(false)} />
        </>
    );
};
