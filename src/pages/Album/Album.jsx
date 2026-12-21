import React, {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {IoPlay} from "react-icons/io5";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as albumService from "../../core/services/AlbumService";
import {sonTungAlbum} from "../../data/SonTungAlbum";
import sontung from "../../assets/images/son-tung-mtp/sontung.jpg";
import SongCard from "../../components/SongCard/SongCard";
import {Avatar, Button, Card, CutFrame, Heading, Pill, Text} from "../../ui";

const tempAlbum = {
    albumId: 1,
    title: "Những Bài Hát Hay Nhất Của Sơn Tùng MTP",
    artists: [{artistId: 2, artistName: "Sơn Tùng M-TP"}],
    coverImageUrl: sontung,
    songs: sonTungAlbum,
};

export function Album() {
    const {playSongList, addSongList, changeSongIndex, toggleIsPlayingSong, isPlayingSong} = usePlayMusic();
    const {id} = useParams();
    const [album, setAlbum] = useState({});

    useEffect(() => {
        let alive = true;
        let timeoutId;
        const load = async () => {
            const temp = await albumService.getAlbumById(id);
            if (alive) setAlbum(temp !== null && temp !== undefined ? temp : tempAlbum);
        };
        const run = async () => {
            try {
                const timeout = new Promise((resolve) => {
                    timeoutId = setTimeout(() => resolve("timeout"), 30000);
                });
                if ((await Promise.race([load(), timeout])) === "timeout" && alive) setAlbum(tempAlbum);
            } catch (error) {
                if (alive) setAlbum(tempAlbum);
            }
        };
        run();
        return () => {
            alive = false;
            clearTimeout(timeoutId);
        };
    }, [id]);

    const songs = Array.isArray(album.songs) ? album.songs : [];

    const handlePlayAlbum = () => {
        if (playSongList !== album.songs) {
            addSongList(album.songs);
            changeSongIndex(0);
        } else {
            toggleIsPlayingSong(!isPlayingSong);
        }
    };

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[320px_minmax(0,1fr)]">
                <div className="flex flex-col gap-4">
                    <CutFrame src={album.coverImageUrl} alt={album.title || ""} className="aspect-square w-full rounded-[36px]"/>
                    <Card className="rounded-[30px]">
                        <Pill variant="soft" size="sm">ALBUM</Pill>
                        <h1 className="m-0 mt-2 text-2xl font-black text-ink">{album.title}</h1>
                        {album.artists?.length > 0 && (
                            <Text size="sm" muted className="m-0 mt-1">
                                {album.artists.map((artist, index) => (
                                    <React.Fragment key={artist.artistId ?? index}>
                                        <Link to={`/artists/${artist.artistName}`} className="text-ink">{artist.artistName}</Link>
                                        {index !== album.artists.length - 1 && ", "}
                                    </React.Fragment>
                                ))}
                            </Text>
                        )}
                        {songs.length > 0 && (
                            <Button className="mt-4" icon={<IoPlay aria-hidden="true"/>} onClick={handlePlayAlbum}>Phát album</Button>
                        )}
                    </Card>
                </div>
                <div className="flex flex-col gap-2">
                    {songs.map((song, index) => (
                        <SongCard key={song.songId ?? index} songList={album.songs} song={song} index={index} rank={index + 1}/>
                    ))}
                </div>
            </div>
            {album.artists?.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Nghệ sĩ tham gia</Heading>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                        {album.artists.map((artist, index) => (
                            <Link key={artist.artistId ?? index} to={`/artists/${artist.artistName}`}
                                  className="flex flex-col items-center gap-3 rounded-card bg-card p-4 text-ink no-underline">
                                <Avatar src={artist.avatar} alt={artist.artistName} size={96}/>
                                <span className="max-w-full truncate font-bold">{artist.artistName}</span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
