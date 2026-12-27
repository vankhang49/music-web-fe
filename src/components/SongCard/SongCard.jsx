import React, {useState} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {SongRow} from "../../ui";
import ModalSongMenu from "../Modal/ModalSongMenu";

/** Hàng bài hát dùng chung; giữ props cũ: songList, song, index. Các prop còn lại (rank, showListens, maxListens, listens, showYear) chuyển cho SongRow. */
export default function SongCard({songList, song, index, ...rowProps}) {
    const {playSongList, songIndexList, addSongList, changeSongIndex, toggleIsPlayingSong, isPlayingSong} = usePlayMusic();
    const [isOpenSongMenu, setIsOpenSongMenu] = useState(false);
    const active = playSongList[songIndexList]?.songId === song.songId;

    const handlePlay = () => {
        if (active) {
            toggleIsPlayingSong(!isPlayingSong);
            return;
        }
        if (playSongList !== songList) addSongList(songList);
        const i = index ?? songList.findIndex((s) => s.songId === song.songId);
        changeSongIndex(i < 0 ? 0 : i);
    };

    return (
        <>
            <SongRow song={song} active={active} playing={active && isPlayingSong}
                     onPlay={handlePlay} onMenu={() => setIsOpenSongMenu(true)} {...rowProps}/>
            {isOpenSongMenu && <ModalSongMenu isOpen={isOpenSongMenu} onClose={() => setIsOpenSongMenu(false)} song={song}/>}
        </>
    );
}
