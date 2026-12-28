import React from "react";
import {IoHeart} from "react-icons/io5";
import * as favoriteService from "../../core/services/FavoriteService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {IconButton, MediaCard} from "../../ui";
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
        <div className="relative">
            <MediaCard image={albumCoverOf(album)} title={album.title} subtitle={album.provide || album.artists?.map((a) => a.artistName).join(", ") || undefined}
                       to={`/albums/${album.albumId}`} onPlay={handlePlay}/>
            <IconButton label="Thêm vào yêu thích" size={36} className="absolute left-5 top-5"
                        onClick={() => favoriteService.addFavoriteAlbum(album)}>
                <IoHeart aria-hidden="true"/>
            </IconButton>
        </div>
    );
}
