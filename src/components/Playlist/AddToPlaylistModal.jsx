import React, {useEffect, useState} from "react";
import {toast} from "react-toastify";
import {IoAdd, IoCheckmarkCircle} from "react-icons/io5";
import * as playlistService from "../../core/services/PlayListService";
import {Button, Input, Modal, PlaylistCover, Text} from "../../ui";
import {songToast} from "../Favorite/SongToast";

const hasSong = (playlist, song) => playlist.songs.some((s) => s.songId === song.songId);

/** Chọn playlist để thêm bài, hoặc tạo playlist mới chứa luôn bài này. */
export function AddToPlaylistModal({song, onClose}) {
    // null: đang tải
    const [playlists, setPlaylists] = useState(null);
    const [failed, setFailed] = useState(false);
    const [name, setName] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        playlistService.getMyPlaylists().then(
            (list) => alive && setPlaylists(list),
            () => alive && setFailed(true));
        return () => {
            alive = false;
        };
    }, []);

    const run = async (action) => {
        if (busy) return;
        setBusy(true);
        try {
            await action();
            onClose();
        } catch (e) {
            // 401: axiosClient đã báo hết phiên.
            if (e?.response?.status !== 401) toast.error("Chưa thêm được vào playlist, thử lại sau");
            setBusy(false);
        }
    };

    const addTo = (playlist) => run(async () => {
        const added = await playlistService.addSongToPlaylist(playlist.playlistId, song.songId);
        if (added) toast.success(...songToast(song, `Đã thêm vào ${playlist.playlistName}`));
        else toast.info(...songToast(song, `Đã có trong ${playlist.playlistName}`));
    });

    const createAndAdd = (e) => {
        e.preventDefault();
        const playlistName = name.trim();
        if (!playlistName) return;
        run(async () => {
            const created = await playlistService.savePlaylistUser({playlistName, playListSongs: [{song: {songId: song.songId}}]});
            if (created) toast.success(...songToast(song, `Đã thêm vào ${playlistName}`));
        });
    };

    return (
        <Modal open aboveVideo onClose={onClose} title="Thêm vào playlist" className="max-w-md">
            <p className="m-0 mb-4 truncate text-sm text-muted">{song.title}</p>
            <form onSubmit={createAndAdd} className="mb-4 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                    <Input wrapperClassName="bg-soft" aria-label="Tên playlist mới" placeholder="Tên playlist mới" maxLength={100}
                           value={name} onChange={(e) => setName(e.target.value)}/>
                </div>
                <Button type="submit" icon={<IoAdd size={18} aria-hidden="true"/>} disabled={busy || !name.trim()}>Tạo</Button>
            </form>
            {failed && <Text muted className="m-0">Chưa tải được playlist, thử lại sau.</Text>}
            {!failed && playlists === null && <Text muted className="m-0">Đang tải…</Text>}
            {playlists?.length === 0 && <Text muted className="m-0">Bạn chưa có playlist nào. Đặt tên ở trên để tạo.</Text>}
            {playlists?.length > 0 && (
                <ul className="m-0 flex max-h-[46vh] list-none flex-col gap-1 overflow-y-auto p-0">
                    {playlists.map((playlist) => {
                        const added = hasSong(playlist, song);
                        return (
                            <li key={playlist.playlistId}>
                                <button type="button" disabled={busy || added} onClick={() => addTo(playlist)}
                                        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-2 py-2 text-left text-ink hover:bg-soft disabled:cursor-default">
                                    <PlaylistCover playlist={playlist} className="h-11 w-11 shrink-0 rounded-xl"/>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-bold">{playlist.playlistName}</span>
                                        <span className="block text-xs text-muted">{added ? "Đã có bài này" : `${playlist.songs.length} bài hát`}</span>
                                    </span>
                                    {added && <IoCheckmarkCircle size={20} className="shrink-0 text-acc-text" aria-hidden="true"/>}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Modal>
    );
}
