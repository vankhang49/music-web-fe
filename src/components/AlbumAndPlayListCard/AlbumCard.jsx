import React from "react";
import {FavoriteButton} from "../Favorite/FavoriteButton";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {MediaCard} from "../../ui";
import {albumCoverOf} from "../../utils/albumCover";

/** Thẻ album dùng chung; giữ prop cũ: album. */
export default function AlbumCard({album}) {
    const {albumOrPlaylistId, addSongList, changeSongIndex, toggleIsPlayingSong, isPlayingSong, setAlbumPlaylistId} = usePlayMusic();

    const handlePlay = () => {
        if (albumOrPlaylistId === album.albumId) {
            toggleIsPlayingSong(!isPlayingSong);
            return;
        }
        addSongList(album.songs);
        changeSongIndex(0);
        setAlbumPlaylistId(album.albumId);
    };

    return (
        <MediaCard image={albumCoverOf(album)} title={album.title} subtitle={album.provide || album.artists?.map((a) => a.artistName).join(", ") || undefined}
                   to={`/albums/${album.albumId}`} onPlay={handlePlay} action={<FavoriteButton kind="album" item={album}/>}/>
    );
}
