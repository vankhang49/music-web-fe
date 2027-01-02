import React from "react";
import {IoPlay} from "react-icons/io5";
import {ArtistLinks, Card, CutFrame, Glass, IconButton, Num, Text} from "../../ui";
import {SongRow} from "../../ui";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {totalListens} from "../../utils/listens";
import {playFromList} from "../../utils/playFromList";
import {FavoriteButton} from "../Favorite/FavoriteButton";
import {useSongMenu} from "../SongMenu/SongMenuContext";

// Phát cả danh sách bắt đầu từ bài `index`.
export function usePlayFromList(songs) {
    const play = usePlayMusic();
    return (index) => playFromList(play, songs, index);
}

// Bài #1 trong CutFrame: hạng ở góc trên trái, nút phát ở góc dưới phải.
export function ChartHero({song, onPlay}) {
    const openSongMenu = useSongMenu();
    if (!song) return null;
    return (
        <div data-testid="chart-hero" onContextMenu={(e) => openSongMenu(e, song)}>
            <CutFrame
                src={song.coverImageUrl}
                alt={song.title}
                className="h-[360px] rounded-[40px] md:h-[440px]"
                corners={{
                    tl: {w: 150, h: 96, r: 30, children: <div className="p-3"><Num size="lg" className="text-acc-text">01</Num></div>},
                    br: {w: 110, h: 96, r: 30, children: (
                        <div className="flex h-full items-center justify-center">
                            <IconButton variant="accent" size={56} label="Phát" onClick={onPlay}>
                                <IoPlay size={24} aria-hidden="true"/>
                            </IconButton>
                        </div>
                    )},
                }}
            >
                <Glass className="absolute bottom-4 left-4 right-[126px] z-[1] rounded-[28px] p-4">
                    <h2 className="m-0 truncate text-xl font-black md:text-2xl">{song.title}</h2>
                    <div className="truncate text-sm font-semibold">
                        <ArtistLinks artists={song.artists}/>{totalListens(song) > 0 && ` · ${totalListens(song).toLocaleString("vi-VN")} lượt nghe`}
                    </div>
                </Glass>
            </CutFrame>
        </div>
    );
}

// Mỗi bài một thẻ bo 28px; thanh lượt nghe tính theo bài #1 (maxListens 0 thì thanh rỗng, không NaN).
export function RankedList({songs, onPlay, size = "lg", showListens = true}) {
    const {playSongList, songIndexList, isPlayingSong, isPlayingFrom} = usePlayMusic();
    const openSongMenu = useSongMenu();
    if (!songs || songs.length === 0) return <Text muted>Chưa có bài hát.</Text>;
    const maxListens = totalListens(songs[0]);
    const current = isPlayingFrom(songs) ? playSongList[songIndexList] : null;
    return (
        <div className="flex flex-col gap-3">
            {songs.map((song, i) => (
                <Card key={song.songId ?? i} padded={false} className="rounded-[28px]">
                    <SongRow
                        song={song}
                        rank={i + 1}
                        size={size}
                        showListens={showListens}
                        maxListens={maxListens}
                        listens={totalListens(song)}
                        active={current === song}
                        playing={isPlayingSong}
                        onPlay={() => onPlay(i)}
                        onContextMenu={(e) => openSongMenu(e, song)}
                        actions={<FavoriteButton item={song}/>}
                    />
                </Card>
            ))}
        </div>
    );
}

// Khung trang BXH: trái là tiêu đề chữ khổng lồ + bộ lọc + bài #1, phải là danh sách.
export function ChartPage({kicker, title, filters, songs, children}) {
    const play = usePlayFromList(songs || []);
    return (
        <div className="grid grid-cols-1 gap-8 px-4 pb-6 pt-2 md:px-6 md:pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="flex min-w-0 flex-col gap-5" style={{containerType: "inline-size"}}>
                <div>
                    <Text as="div" size="sm" muted className="font-bold tracking-wide">{kicker}</Text>
                    <Num as="h1" size="xl" className="m-0 block break-words text-ink" style={{fontSize: "clamp(48px, 19cqw, 118px)", lineHeight: 0.95}}>
                        {title.split(" ").map((w, i) => <span key={i} className="whitespace-nowrap">{i > 0 && " "}{w}</span>)}<span className="text-acc">.</span>
                    </Num>
                </div>
                {filters}
                <ChartHero song={songs?.[0]} onPlay={() => play(0)}/>
            </div>
            <div className="flex min-w-0 flex-col gap-6">
                {children}
                <RankedList songs={songs} onPlay={play}/>
            </div>
        </div>
    );
}
