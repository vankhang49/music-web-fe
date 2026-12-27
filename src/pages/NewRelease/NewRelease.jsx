import React, {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as songService from "../../core/services/SongService";
import * as albumService from "../../core/services/AlbumService";
import SongCard from "../../components/SongCard/SongCard";
import {Heading, MediaCard, Pill} from "../../ui";
import {albumCoverOf} from "../../utils/albumCover";

const NATIONALS = [["", "Tất cả"], ["Việt Nam", "Việt Nam"], ["Âu Mỹ", "Âu Mỹ"], ["Hàn Quốc", "Hàn Quốc"], ["Nhật Bản", "Nhật Bản"]];

const timeCalculate = (dateTimeString) => {
    const now = new Date();
    const date = new Date(dateTimeString);
    if (Number.isNaN(date.getTime())) return "";
    const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);
    if (days <= 0) return "Hôm nay";
    if (days === 1) return "Hôm qua";
    if (days < 30) return `${days} ngày trước`;
    if (days < 365) return `${Math.floor(days / 30)} tháng trước`;
    return `${Math.floor(days / 365)} năm trước`;
};

export default function NewRelease() {
    const {playSongList, addSongList, changeSongIndex} = usePlayMusic();
    const [national, setNational] = useState("");
    const [releaseSongs, setReleaseSongs] = useState([]);
    const [releaseAlbums, setReleaseAlbums] = useState([]);
    const {option} = useParams();
    // Chỉ "albums" là tab Album; mọi giá trị khác (songs, song cũ...) là tab Bài hát.
    const isSongs = option !== "albums";

    useEffect(() => {
        let alive = true;
        const load = async () => {
            if (isSongs) {
                const t = await songService.getNewSongsRelease(national);
                if (alive) setReleaseSongs(Array.isArray(t) ? t : []);
            } else {
                const t = await albumService.getAllNewAlbumsRelease(national);
                if (alive) setReleaseAlbums(Array.isArray(t) ? t : []);
            }
        };
        load();
        return () => {
            alive = false;
        };
    }, [national, isSongs]);

    const playAlbum = (album) => {
        if (!album.songs?.length) return;
        if (playSongList !== album.songs) addSongList(album.songs);
        changeSongIndex(0);
    };

    const tab = (active) => `rounded-full px-5 py-2 text-sm font-bold no-underline ${active ? "bg-acc text-on-acc" : "bg-soft text-ink"}`;

    return (
        <div className="flex flex-col gap-6 px-4 pb-6 md:px-0">
            <Heading level={1} className="m-0">Mới phát hành</Heading>
            <div className="flex gap-2">
                <Link to="/new-release/songs" className={tab(isSongs)}>Bài hát</Link>
                <Link to="/new-release/albums" className={tab(!isSongs)}>Album</Link>
            </div>
            <div role="group" aria-label="Quốc gia" className="flex flex-wrap gap-2">
                {NATIONALS.map(([value, label]) => (
                    <Pill key={label} as="button" aria-pressed={national === value}
                          variant={national === value ? "solid" : "outline"}
                          className={national === value ? "cursor-pointer" : "cursor-pointer bg-transparent"} onClick={() => setNational(value)}>
                        {label}
                    </Pill>
                ))}
            </div>
            {isSongs ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {releaseSongs.map((song, index) => (
                        <SongCard key={song.songId ?? index} songList={releaseSongs} song={song} index={index} rank={index + 1} showYear/>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                    {releaseAlbums.map((album, index) => (
                        <MediaCard key={album.albumId ?? index} image={albumCoverOf(album)} title={album.title}
                                   subtitle={[album.artists?.map((a) => a.artistName).join(", "), timeCalculate(album.dateCreate)].filter(Boolean).join(" · ")}
                                   to={`/albums/${album.albumId}`} onPlay={album.songs?.length ? () => playAlbum(album) : undefined}/>
                    ))}
                </div>
            )}
        </div>
    );
}
