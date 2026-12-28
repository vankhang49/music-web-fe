import React, {useState} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {SongRow} from "../../ui";
import ModalSongMenu from "../Modal/ModalSongMenu";
import {playFromList} from "../../utils/playFromList";

/** Hàng bài hát dùng chung; giữ props cũ: songList, song, index. Các prop còn lại (rank, showListens, maxListens, listens, showYear) chuyển cho SongRow. */
export default function SongCard({songList, song, index, ...rowProps}) {
    const play = usePlayMusic();
    const {playSongList, songIndexList, toggleIsPlayingSong, isPlayingSong} = play;
    const [isOpenSongMenu, setIsOpenSongMenu] = useState(false);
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
        <>
            <SongRow song={song} active={active} playing={active && isPlayingSong}
                     onPlay={handlePlay} onMenu={() => setIsOpenSongMenu(true)} {...rowProps}/>
            {isOpenSongMenu && <ModalSongMenu isOpen={isOpenSongMenu} onClose={() => setIsOpenSongMenu(false)} song={song}/>}
        </>
    );
}
