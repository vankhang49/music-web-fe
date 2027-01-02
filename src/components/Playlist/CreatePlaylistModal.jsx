import React, {useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate} from "react-router-dom";
import {toast} from "react-toastify";
import * as playlistService from "../../core/services/PlayListService";
import {Button, Field, Input, Modal} from "../../ui";
import {useLoginGate} from "./useLoginGate";

/** Tạo playlist rồi mở trang của nó. */
const CreatePlaylistModal = ({isOpen, onClose}) => {
    const navigate = useNavigate();
    const requireLogin = useLoginGate();
    const [saving, setSaving] = useState(false);
    const {register, handleSubmit, reset, formState: {errors}} = useForm({});

    const close = () => {
        reset();
        onClose();
    };

    const onSubmit = async ({playlistName}) => {
        if (saving || requireLogin() == null) return;
        setSaving(true);
        try {
            const created = await playlistService.savePlaylistUser({playlistName: playlistName.trim()});
            toast.success("Đã tạo playlist");
            close();
            navigate(created?.playlistId ? `/playlists/${created.playlistId}` : "/playlists");
        } catch (e) {
            toast.error("Chưa tạo được playlist, thử lại sau");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={!!isOpen} onClose={close} title="Tạo playlist mới" className="max-w-md">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <Field htmlFor="playlist-name" error={errors.playlistName?.message}>
                    <Input id="playlist-name" wrapperClassName="bg-soft" placeholder="Tên playlist" aria-label="Tên playlist"
                           maxLength={100} invalid={!!errors.playlistName}
                           {...register("playlistName", {validate: (v) => Boolean(v?.trim()) || "Không được để trống!"})}/>
                </Field>
                <Button type="submit" size="lg" disabled={saving}>Tạo mới</Button>
            </form>
        </Modal>
    );
};

export default CreatePlaylistModal;
