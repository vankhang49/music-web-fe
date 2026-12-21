import React from 'react';
import {useForm} from "react-hook-form";
import * as PlaylistService from "../../core/services/PlayListService";
import {toast} from "react-toastify";
import {Button, Field, Input, Modal} from "../../ui";
import {useNavigate} from "react-router-dom";
import {readUser} from "../../utils/readUser";

const CreatePlaylistModal = ({isOpen, onClose}) => {
    const navigate = useNavigate();
    const {register, handleSubmit, reset, formState: {errors}} = useForm({});

    const close = () => {
        reset();
        onClose();
    };

    const onSubmit = async (data) => {
        try {
            const user = readUser();
            const userId = user?.userId;
            if (userId) {
                data.userId = userId;
            }
            await PlaylistService.savePlaylistUser(data);
            toast.success("Thêm playlist thành công!");
            close();
            navigate("/playlist");
        } catch (e) {
            console.error("Error adding playlist:", e);
            toast.error("Thêm playlist thất bại!");
        }
    };

    return (
        <Modal open={!!isOpen} onClose={close} title="Tạo playlist mới" className="max-w-md">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <Field htmlFor="playlist-name" error={errors.playlistName?.message}>
                    <Input id="playlist-name" wrapperClassName="bg-soft" placeholder="Tên playlist" aria-label="Tên playlist"
                           invalid={!!errors.playlistName}
                           {...register("playlistName", {required: "Không được để trống!"})}/>
                </Field>
                <Button type="submit" size="lg">Tạo mới</Button>
            </form>
        </Modal>
    );
};

export default CreatePlaylistModal;
