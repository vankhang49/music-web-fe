import React, {useEffect, useState} from "react";
import {Link, useOutletContext} from "react-router-dom";
import {IoChevronBack, IoChevronForward, IoPlay} from "react-icons/io5";
import * as albumsService from "../../core/services/AlbumService";
import * as songService from "../../core/services/SongService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import AlbumCard from "../../components/AlbumAndPlayListCard/AlbumCard";
import SongCard from "../../components/SongCard/SongCard";
import {totalListens} from "../../utils/listens";
import {CutFrame, Glass, Heading, IconButton, Num, Pill, Row, Text} from "../../ui";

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
    const [newSongs, setNewSongs] = useState([]);
    const [newAlbums, setNewAlbums] = useState([]);
    const recentSongs = useOutletContext()?.recentSongs || [];

    useEffect(() => {
        let alive = true;
        // Chỉ hiện dữ liệu thật (spec 5.5): API lỗi hoặc rỗng thì khối tương ứng ẩn đi.
        albumsService.getAllSuggestedAlbums().then((a) => {
            if (alive) setAlbums(Array.isArray(a) ? a : []);
        }).catch(() => {});
        songService.getAllSuggestedSongs().then((s) => {
            if (alive) setSuggestedSongs(Array.isArray(s) ? s : []);
        }).catch(() => {});
        songService.getTop3SongsIn7Days().then((t) => {
            if (alive && Array.isArray(t)) setTopSongs(t);
        }).catch(() => {});
        // Danh sách rỗng thì BE trả 204, data không phải mảng.
        songService.getNewSongsRelease("").then((s) => {
            if (alive && Array.isArray(s)) setNewSongs(s.slice(0, 9));
        }).catch(() => {});
        albumsService.getAllNewAlbumsRelease("").then((a) => {
            if (alive && Array.isArray(a)) setNewAlbums(a.slice(0, 6));
        }).catch(() => {});
        return () => {
            alive = false;
        };
    }, []);

    const albumGrid = "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6";
    const songGrid = "grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3";

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <Banner songs={topSongs}/>
            {recentSongs.length > 0 && (
                <section>
                    <SectionHead title="Nghe gần đây"/>
                    <div className={songGrid}>
                        {recentSongs.map((song, index) => (
                            <SongCard key={song.songId} songList={recentSongs} song={song} index={index}/>
                        ))}
                    </div>
                </section>
            )}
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
            {newSongs.length > 0 && (
                <section>
                    <SectionHead title="Mới phát hành" to="/new-release/songs"/>
                    <div className={songGrid}>
                        {newSongs.map((song, index) => (
                            <SongCard key={song.songId ?? index} songList={newSongs} song={song} index={index}/>
                        ))}
                    </div>
                </section>
            )}
            {newAlbums.length > 0 && (
                <section>
                    <SectionHead title="Nhạc hot gây bão" to="/new-release/albums"/>
                    <div className={albumGrid}>
                        {newAlbums.map((album, index) => <AlbumCard key={album.albumId ?? index} album={album}/>)}
                    </div>
                </section>
            )}
        </div>
    );
}

export default HomePage;
