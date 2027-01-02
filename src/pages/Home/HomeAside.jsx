import React from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {FavoriteButton} from "../../components/Favorite/FavoriteButton";
import {useSongMenu} from "../../components/SongMenu/SongMenuContext";
import {Card, Heading, MiniPlayer, SongRow, usePlayerControls} from "../../ui";

const QUEUE_LIMIT = 6;

/** Cột phải trang chủ: trình phát dạng thẻ + các bài tiếp theo trong hàng chờ. Không có bài thì không hiện gì. */
export function HomeAside({onOpenNowPlaying}) {
    const {playSongList, songIndexList, changeSongIndex} = usePlayMusic();
    const {prev, next} = usePlayerControls();
    const openSongMenu = useSongMenu();
    const current = playSongList[songIndexList];
    if (!current) return null;
    const upcoming = playSongList
        .map((song, index) => ({song, index}))
        .filter(({index}) => index > songIndexList)
        .slice(0, QUEUE_LIMIT);
    return (
        <>
            <MiniPlayer variant="card" onPrev={prev} onNext={next} onOpenNowPlaying={onOpenNowPlaying}
                        onContextMenu={(e) => openSongMenu(e, current)}
                        actions={<FavoriteButton item={current}/>}/>
            {upcoming.length > 0 && (
                <Card>
                    <Heading level={3} className="mb-2">Tiếp theo</Heading>
                    {upcoming.map(({song, index}) => (
                        <SongRow key={`${song.songId}-${index}`} song={song} onPlay={() => changeSongIndex(index)}
                                 onContextMenu={(e) => openSongMenu(e, song)}/>
                    ))}
                </Card>
            )}
        </>
    );
}
