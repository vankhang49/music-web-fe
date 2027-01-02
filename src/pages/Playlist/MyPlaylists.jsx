import React, {useCallback, useEffect, useState} from "react";
import {IoAdd} from "react-icons/io5";
import CreatePlaylistModal from "../../components/Playlist/CreatePlaylistModal";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as playlistService from "../../core/services/PlayListService";
import {Button, Card, Heading, MediaCard, PlaylistCover, Text} from "../../ui";
import {playFromList} from "../../utils/playFromList";

/** Playlist do người đang đăng nhập tạo. */
export function MyPlaylists() {
    const play = usePlayMusic();
    // null: đang tải
    const [playlists, setPlaylists] = useState(null);
    const [failed, setFailed] = useState(false);
    const [creating, setCreating] = useState(false);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            setPlaylists(await playlistService.getMyPlaylists());
        } catch (e) {
            setFailed(true);
        }
    }, []);
    useEffect(() => {
        load();
    }, [load]);

    return (
        <div className="flex flex-col gap-6 px-4 pb-6 md:px-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Heading level={1} className="m-0">Playlist của tôi</Heading>
                <Button icon={<IoAdd size={18} aria-hidden="true"/>} onClick={() => setCreating(true)}>Tạo playlist</Button>
            </div>
            {failed && (
                <Card className="flex flex-wrap items-center gap-4 rounded-[30px]">
                    <Text className="m-0">Chưa tải được playlist.</Text>
                    <Button variant="soft" onClick={load}>Thử lại</Button>
                </Card>
            )}
            {playlists?.length === 0 && (
                <Card className="rounded-[30px]">
                    <Text muted className="m-0">Bạn chưa có playlist nào. Tạo một playlist, rồi chuột phải vào bài hát và chọn "Thêm vào playlist".</Text>
                </Card>
            )}
            {playlists?.length > 0 && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                    {playlists.map((playlist) => (
                        <MediaCard key={playlist.playlistId} title={playlist.playlistName} subtitle={`${playlist.songs.length} bài hát`}
                                   cover={<PlaylistCover playlist={playlist} className="h-full w-full"/>}
                                   to={`/playlists/${playlist.playlistId}`}
                                   onPlay={playlist.songs.length ? () => playFromList(play, playlist.songs, 0) : undefined}/>
                    ))}
                </div>
            )}
            <CreatePlaylistModal isOpen={creating} onClose={() => setCreating(false)}/>
        </div>
    );
}
