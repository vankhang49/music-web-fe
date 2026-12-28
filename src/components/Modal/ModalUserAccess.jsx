import React, { useState } from 'react';
import ModalMenuSigUp from './ModalMenuSign';
import * as userService from "../../core/services/AuthenticationService";
import {toast} from "react-toastify";
import {useNavigate} from "react-router-dom";
import {Button, Modal} from "../../ui";
import {useAuth} from "../../core/contexts/AuthContext";

export const ModalUserAccess = ({ isOpen, onClose }) => {
    const [isOpenModalMenu, setIsOpenModalMenu] = useState(false);
    const {status, user} = useAuth();
    const isAuthenticated = status === "authenticated";

    const navigate = useNavigate();

    const openAppearance = () => {
        onClose();
        navigate("/me/appearance");
    };

    const handleModal = () => {
        onClose(); // Đóng Modal hiện tại
        setIsOpenModalMenu(true); // Mở ModalMenuSigUp
    };

    const handleLogout = async () => {
        try {
            await userService.logout();
            toast.success("Đăng xuất thành công!");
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
                        <Button onClick={openAppearance}>Giao diện của tôi</Button>
                        <Button variant="soft" onClick={handleLogout}>Đăng xuất</Button>
                    </div>
                }
            </Modal>
            <ModalMenuSigUp isOpen={isOpenModalMenu} onClose={() => setIsOpenModalMenu(false)} />
        </>
    );
};
