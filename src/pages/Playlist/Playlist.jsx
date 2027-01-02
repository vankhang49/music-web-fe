import React, {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {toast} from "react-toastify";
import {IoClose, IoPlay, IoTrashOutline} from "react-icons/io5";
import {FavoriteButton} from "../../components/Favorite/FavoriteButton";
import SongCard from "../../components/SongCard/SongCard";
import {useAuth} from "../../core/contexts/AuthContext";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as playlistService from "../../core/services/PlayListService";
import {Button, Card, IconButton, Modal, PlaylistCover, Text} from "../../ui";
import {playFromList} from "../../utils/playFromList";

/** Một playlist. Ai có link cũng xem và nghe được; chỉ chủ playlist thấy nút bỏ bài và xóa. */
export function Playlist() {
    const {id} = useParams();
    const navigate = useNavigate();
    const play = usePlayMusic();
    const {user} = useAuth();
    const [playlist, setPlaylist] = useState(null);
    // loading | found | missing
    const [status, setStatus] = useState("loading");
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        setStatus("loading");
        setPlaylist(null);
        playlistService.getPlaylist(id).then((found) => {
            if (!alive) return;
            setPlaylist(found);
            setStatus(found ? "found" : "missing");
        });
        return () => {
            alive = false;
        };
    }, [id]);

    if (status === "loading") return null;
    if (status === "missing") {
        return (
            <div className="flex flex-col gap-4 px-4 pb-6 md:px-0">
                <Card className="rounded-[30px]"><Text className="m-0">Không tìm thấy playlist.</Text></Card>
            </div>
        );
    }

    const {songs} = playlist;
    const isOwner = user?.userId != null && playlist.appUser?.userId === user.userId;

    const removeSong = async (song) => {
        try {
            await playlistService.removeSongFromPlaylist(playlist.playlistId, song.songId);
            setPlaylist((p) => ({...p, songs: p.songs.filter((s) => s.songId !== song.songId)}));
        } catch (e) {
            if (e?.response?.status !== 401) toast.error("Chưa bỏ được bài này, thử lại sau");
        }
    };

    const removePlaylist = async () => {
        setBusy(true);
        try {
            await playlistService.deletePlaylist(playlist.playlistId);
            toast.success("Đã xóa playlist");
            navigate("/playlists", {replace: true});
        } catch (e) {
            if (e?.response?.status !== 401) toast.error("Chưa xóa được playlist, thử lại sau");
            setBusy(false);
        }
    };

    return (
        <div className="grid grid-cols-1 gap-6 px-4 pb-6 md:grid-cols-[320px_minmax(0,1fr)] md:px-0">
            <div className="flex flex-col gap-4">
                <PlaylistCover playlist={playlist} className="aspect-square w-full overflow-hidden rounded-[36px]"/>
                <Card className="rounded-[30px]">
                    <h1 className="m-0 break-words text-2xl font-black text-ink">{playlist.playlistName}</h1>
                    <Text size="sm" muted className="m-0 mt-1">
                        {["Playlist", `${songs.length} bài hát`, playlist.appUser?.fullName].filter(Boolean).join(" · ")}
                    </Text>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        {songs.length > 0 && (
                            <Button icon={<IoPlay aria-hidden="true"/>} onClick={() => playFromList(play, songs, 0)}>Phát playlist</Button>
                        )}
                        {isOwner && (
                            <IconButton label="Xóa playlist" onClick={() => setConfirming(true)}>
                                <IoTrashOutline size={20} aria-hidden="true"/>
                            </IconButton>
                        )}
                    </div>
                </Card>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
                {songs.length === 0 && (
                    <Card className="rounded-[30px]">
                        <Text muted className="m-0">
                            Playlist chưa có bài nào.{isOwner && ' Chuột phải vào một bài hát (hoặc bấm "...") rồi chọn "Thêm vào playlist".'}
                        </Text>
                    </Card>
                )}
                {songs.map((song, index) => (
                    <SongCard key={song.songId} songList={songs} song={song} index={index}
                              actions={
                                  <>
                                      <FavoriteButton item={song}/>
                                      {isOwner && (
                                          <IconButton label="Bỏ khỏi playlist" size={36} onClick={() => removeSong(song)}>
                                              <IoClose size={18} aria-hidden="true"/>
                                          </IconButton>
                                      )}
                                  </>
                              }/>
                ))}
            </div>
            <Modal open={confirming} onClose={() => setConfirming(false)} title="Xóa playlist?" className="max-w-sm">
                <Text muted className="m-0 mb-5">"{playlist.playlistName}" sẽ bị xóa hẳn. Các bài hát trong đó vẫn còn trên web.</Text>
                <div className="flex justify-end gap-2">
                    <Button variant="soft" onClick={() => setConfirming(false)}>Giữ lại</Button>
                    <Button disabled={busy} onClick={removePlaylist}>Xóa</Button>
                </div>
            </Modal>
        </div>
    );
}
