import React, {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {IoChevronBack, IoChevronForward, IoPlay} from "react-icons/io5";
import * as albumsService from "../../core/services/AlbumService";
import * as songService from "../../core/services/SongService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {songSuggestions} from "../../data/songSuggestions";
import {albumsWantToListen} from "../../data/albumsWantToListen";
import AlbumCard from "../../components/AlbumAndPlayListCard/AlbumCard";
import SongCard from "../../components/SongCard/SongCard";
import {CutFrame, Glass, Heading, IconButton, MediaCard, Num, Pill, Row, Text} from "../../ui";

// Danh sách "Nghe gần đây" có sẵn từ trước (chưa có API lịch sử nghe); chỉ hiển thị, không có hành động.
const RECENT = [
    {title: "#zingchat", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/e/d/2/5/ed251cf560be4747e7737b535c357f07.jpg"},
    {title: "V-Pop mới ra lò", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/2/c/7/4/2c7465f78a167a8a5574959f8ed56e3d.jpg"},
    {title: "Những bài hát hay nhất của Jack - J97", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/c/b/5/2/cb5210a2f85409e2bfb4275b0dfefc26.jpg"},
    {title: "Remix thịnh hành", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/7/c/7/f/7c7fb0d2d81339468e6c582e57b0548e.jpg"},
    {title: "Today's V-Pop Hits", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/5/9/8/4/598431ad22ed29c7807b3b2c34482f94.jpg"},
    {title: "Psytrance Universe", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/d/9/3/a/d93a2a516502800681b3bbc5f3091a2b.jpg"},
    {title: "Nhạc trẻ Balad cực thấm", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/2/f/2/b/2f2b44d76526981e9b5052980bf1cd05.jpg"},
    {title: "Trending Gen Z", image: "https://photo-resize-zmp3.zmdcdn.me/w320_r1x1_jpeg/cover/e/f/3/5/ef35dc1f44cdf72ff581f2119a3069a5.jpg"},
];

// songListens từ API là mảng {dateCreate, total}; chấp nhận cả số.
export const totalListens = (song) => {
    const l = song?.songListens;
    if (Array.isArray(l)) return l.reduce((sum, x) => sum + (Number(x?.total) || 0), 0);
    return Number(l) || 0;
};

function SectionHead({title, to}) {
    return (
        <Row align="center" justify="between" className="mb-4">
            <Heading level={2}>{title}</Heading>
            {to && (
                <Link to={to} className="inline-flex items-center gap-1 rounded-full bg-soft px-4 py-1.5 text-sm font-semibold text-ink no-underline">
                    Tất cả <IoChevronForward aria-hidden="true"/>
                </Link>
            )}
        </Row>
    );
}

function Banner({songs}) {
    const [i, setI] = useState(0);
    const {addSongList, changeSongIndex, playSongList} = usePlayMusic();
    const song = songs[i] || songs[0];
    if (!song) return null;
    const artists = (song.artists || []).map((a) => a.artistName).join(", ");
    const play = () => {
        if (playSongList !== songs) addSongList(songs);
        changeSongIndex(i);
    };
    const step = (d) => setI((i + d + songs.length) % songs.length);
    return (
        <div data-testid="home-banner" className="relative">
            <CutFrame
                src={song.coverImageUrl}
                alt={song.title}
                className="h-[440px] md:h-[460px] rounded-[40px]"
                corners={{
                    tl: {
                        w: 250, h: 120, r: 30,
                        children: (
                            <div className="flex h-full flex-col justify-between p-3">
                                <Pill variant="accent">#{i + 1} · 7 ngày qua</Pill>
                                <Num size="lg" aria-hidden="true">{String(i + 1).padStart(2, "0")}</Num>
                            </div>
                        ),
                    },
                    br: {
                        w: 260, h: 100, r: 30,
                        children: (
                            <div className="flex h-full items-center gap-3 p-3">
                                <IconButton variant="accent" size={56} label="Phát" onClick={play}>
                                    <IoPlay size={24} aria-hidden="true"/>
                                </IconButton>
                                <div>
                                    <Num size="md">{totalListens(song).toLocaleString("vi-VN")}</Num>
                                    <Text as="div" size="xs" muted>lượt nghe</Text>
                                </div>
                            </div>
                        ),
                    },
                }}
            >
                <Glass className="absolute bottom-[120px] left-4 right-4 z-[1] rounded-[28px] p-4 md:bottom-5 md:left-5 md:right-auto md:max-w-[55%] md:p-5">
                    <div className="text-xs font-bold tracking-wide">BÀI HÁT</div>
                    <h2 className="m-0 mt-1 truncate text-2xl font-black md:text-4xl">{song.title}</h2>
                    <div className="mt-1 truncate text-sm font-semibold">{artists}</div>
                </Glass>
            </CutFrame>
            {songs.length > 1 && (
                <div className="absolute right-4 top-4 z-[3] flex gap-2">
                    <IconButton label="Bài trước" onClick={() => step(-1)}><IoChevronBack aria-hidden="true"/></IconButton>
                    <IconButton label="Bài sau" onClick={() => step(1)}><IoChevronForward aria-hidden="true"/></IconButton>
                </div>
            )}
        </div>
    );
}

function HomePage() {
    const [albums, setAlbums] = useState([]);
    const [suggestedSongs, setSuggestedSongs] = useState([]);
    const [topSongs, setTopSongs] = useState([]);

    useEffect(() => {
        let alive = true;
        let timeoutId;
        const fallback = () => {
            if (!alive) return;
            setAlbums(albumsWantToListen);
            setSuggestedSongs(songSuggestions);
        };
        const load = async () => {
            const a = await albumsService.getAllSuggestedAlbums();
            if (alive) setAlbums(a.length > 0 ? a : albumsWantToListen);
            const s = await songService.getAllSuggestedSongs();
            if (alive) setSuggestedSongs(s.length > 0 ? s : songSuggestions);
        };
        const run = async () => {
            try {
                const timeout = new Promise((resolve) => {
                    timeoutId = setTimeout(() => resolve("timeout"), 30000);
                });
                if ((await Promise.race([load(), timeout])) === "timeout") fallback();
            } catch (error) {
                console.error("Lỗi khi gọi API:", error);
                fallback();
            }
        };
        run();
        songService.getTop3SongsIn7Days().then((t) => {
            if (alive && Array.isArray(t)) setTopSongs(t);
        }).catch(() => {});
        return () => {
            alive = false;
            clearTimeout(timeoutId);
        };
    }, []);

    const albumGrid = "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6";
    const songGrid = "grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3";

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <Banner songs={topSongs}/>
            <section>
                <SectionHead title="Nghe gần đây"/>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-8">
                    {RECENT.map((r) => <MediaCard key={r.title} image={r.image} title={r.title}/>)}
                </div>
            </section>
            {suggestedSongs.length > 0 && (
                <section>
                    <SectionHead title="Gợi ý dành cho bạn" to="/new-release/songs"/>
                    <div className={songGrid}>
                        {suggestedSongs.map((song, index) => (
                            <SongCard key={song.songId ?? index} songList={suggestedSongs} song={song} index={index}/>
                        ))}
                    </div>
                </section>
            )}
            {albums.length > 0 && (
                <section>
                    <SectionHead title="Có thể bạn muốn nghe" to="/new-release/albums"/>
                    <div className={albumGrid}>
                        {albums.map((album, index) => <AlbumCard key={album.albumId ?? index} album={album}/>)}
                    </div>
                </section>
            )}
            {suggestedSongs.length > 0 && (
                <section>
                    <SectionHead title="Mới phát hành" to="/new-release/songs"/>
                    <div className={songGrid}>
                        {suggestedSongs.map((song, index) => (
                            <SongCard key={song.songId ?? index} songList={suggestedSongs} song={song} index={index}/>
                        ))}
                    </div>
                </section>
            )}
            {albums.length > 0 && (
                <section>
                    <SectionHead title="Nhạc hot gây bão" to="/new-release/albums"/>
                    <div className={albumGrid}>
                        {albums.map((album, index) => <AlbumCard key={album.albumId ?? index} album={album}/>)}
                    </div>
                </section>
            )}
        </div>
    );
}

export default HomePage;
