import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {SongRow} from "../../ui";
import {useSongMenu} from "../SongMenu/SongMenuContext";

/** Hàng chờ (tab "Tiếp theo" của màn Đang phát): bài đã nghe, bài đang phát, bài kế tiếp. */
export function PlayQueue() {
    const {
        playSongList,
        songIndexList,
        isPlayingSong,
        toggleIsPlayingSong,
        changeSongIndex
    } = usePlayMusic();
    const openSongMenu = useSongMenu();

    const current = playSongList[songIndexList];
    const played = playSongList.slice(0, songIndexList);
    const upcoming = playSongList.slice(songIndexList + 1);

    const handlePlaySong = () => {
        toggleIsPlayingSong(!isPlayingSong);
    }

    const row = (song, index) => (
        <SongRow key={`${song.songId}-${index}`} song={song} onPlay={() => changeSongIndex(index)}
                 onContextMenu={(e) => openSongMenu(e, song)}/>
    );

    return (
        <div className="flex flex-col gap-1">
            {played.length > 0 && (
                <div className="opacity-60">
                    {played.map((song, i) => row(song, i))}
                </div>
            )}
            {current && (
                <div className="sticky top-0 z-[1] rounded-card bg-card">
                    <SongRow song={current} active playing={isPlayingSong} onPlay={handlePlaySong}
                             onContextMenu={(e) => openSongMenu(e, current)}/>
                </div>
            )}
            <h3 className="m-0 mt-3 px-3 text-xs font-bold uppercase tracking-wide text-muted">Tiếp theo</h3>
            {upcoming.length > 0
                ? upcoming.map((song, i) => row(song, songIndexList + 1 + i))
                : <p className="m-0 px-3 py-2 text-sm text-muted">Không còn bài nào trong hàng chờ.</p>}
        </div>
    );
}
