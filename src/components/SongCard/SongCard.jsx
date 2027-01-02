import React from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {SongRow} from "../../ui";
import {FavoriteButton} from "../Favorite/FavoriteButton";
import {useSongMenu} from "../SongMenu/SongMenuContext";
import {playFromList} from "../../utils/playFromList";

/** Hàng bài hát dùng chung; giữ props cũ: songList, song, index. Các prop còn lại (rank, showListens, maxListens, listens, showYear) chuyển cho SongRow. */
export default function SongCard({songList, song, index, ...rowProps}) {
    const play = usePlayMusic();
    const {playSongList, songIndexList, toggleIsPlayingSong, isPlayingSong} = play;
    const openSongMenu = useSongMenu();
    const openMenu = (e) => openSongMenu(e, song);
    const active = playSongList[songIndexList]?.songId === song.songId;

    const handlePlay = () => {
        if (active) {
            toggleIsPlayingSong(!isPlayingSong);
            return;
        }
        const i = index ?? songList.findIndex((s) => s.songId === song.songId);
        playFromList(play, songList, i < 0 ? 0 : i);
    };

    return (
        <SongRow song={song} active={active} playing={active && isPlayingSong}
                 onPlay={handlePlay} onMenu={openMenu} onContextMenu={openMenu}
                 actions={<FavoriteButton item={song}/>} {...rowProps}/>
    );
}
