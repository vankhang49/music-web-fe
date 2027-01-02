import React, {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {IoPlay} from "react-icons/io5";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as albumService from "../../core/services/AlbumService";
import {FavoriteButton} from "../../components/Favorite/FavoriteButton";
import SongCard from "../../components/SongCard/SongCard";
import {albumCoverOf} from "../../utils/albumCover";
import {Avatar, Button, Card, CutFrame, Heading, Text} from "../../ui";

// API trả {} (lỗi) hoặc [] (không có) khi không tìm thấy; chỉ coi là album khi có id hoặc tên.
const isAlbum = (a) => Boolean(a) && typeof a === "object" && !Array.isArray(a) && (a.albumId != null || Boolean(a.title));

const TYPE_LABELS = {ALBUM: "Album", EP: "EP", SINGLE: "Single"};

export function Album() {
    const {addSongList, changeSongIndex, toggleIsPlayingSong, isPlayingSong, isPlayingFrom} = usePlayMusic();
    const {id} = useParams();
    const [album, setAlbum] = useState({});
    // loading | found | missing
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        let alive = true;
        setStatus("loading");
        setAlbum({});
        albumService.getAlbumById(id).then(
            (a) => {
                if (!alive) return;
                setAlbum(isAlbum(a) ? a : {});
                setStatus(isAlbum(a) ? "found" : "missing");
            },
            () => alive && setStatus("missing")
        );
        return () => {
            alive = false;
        };
    }, [id]);

    const songs = Array.isArray(album.songs) ? album.songs : [];
    const artistLinks = album.artists?.length > 0 && (
        <span>
            {album.artists.map((artist, index) => (
                <React.Fragment key={artist.artistId ?? index}>
                    <Link to={`/artists/${encodeURIComponent(artist.artistName)}`} className="text-ink">{artist.artistName}</Link>
                    {index !== album.artists.length - 1 && ", "}
                </React.Fragment>
            ))}
        </span>
    );
    // Dòng đầu trang chỉ ghép các phần có dữ liệu: loại · năm · ca sĩ.
    const meta = [TYPE_LABELS[album.albumType], album.releaseDate?.slice(0, 4), artistLinks].filter(Boolean);

    const handlePlayAlbum = () => {
        if (!isPlayingFrom(album.songs)) {
            addSongList(album.songs);
            changeSongIndex(0);
        } else {
            toggleIsPlayingSong(!isPlayingSong);
        }
    };

    if (status === "missing") {
        return (
            <div className="flex flex-col gap-4 px-4 pb-6 md:px-0">
                <Card className="rounded-[30px]">
                    <Text className="m-0">Không tìm thấy album.</Text>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[320px_minmax(0,1fr)]">
                <div className="flex flex-col gap-4">
                    <CutFrame src={albumCoverOf(album)} alt={album.title || ""} className="aspect-square w-full rounded-[36px]"/>
                    <Card className="rounded-[30px]">
                        <h1 className="m-0 text-2xl font-black text-ink">{album.title}</h1>
                        {meta.length > 0 && (
                            <Text size="sm" muted className="m-0 mt-1" data-testid="album-meta">
                                {meta.map((part, index) => (
                                    <React.Fragment key={index}>
                                        {index > 0 && " · "}
                                        {part}
                                    </React.Fragment>
                                ))}
                            </Text>
                        )}
                        {album.albumId != null && (
                            <div className="mt-4 flex items-center gap-3">
                                {songs.length > 0 && (
                                    <Button icon={<IoPlay aria-hidden="true"/>} onClick={handlePlayAlbum}>Phát album</Button>
                                )}
                                <FavoriteButton kind="album" item={album} size={44}/>
                            </div>
                        )}
                    </Card>
                </div>
                <div className="flex flex-col gap-2">
                    {songs.map((song, index) => (
                        <SongCard key={song.songId ?? index} songList={album.songs} song={song} index={index}/>
                    ))}
                </div>
            </div>
            {album.artists?.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Nghệ sĩ tham gia</Heading>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                        {album.artists.map((artist, index) => (
                            <Link key={artist.artistId ?? index} to={`/artists/${encodeURIComponent(artist.artistName)}`}
                                  className="flex flex-col items-center gap-3 rounded-card bg-card p-4 text-ink no-underline">
                                <Avatar src={artist.avatar} name={artist.artistName} alt={artist.artistName} size={96}/>
                                <span className="max-w-full truncate font-bold">{artist.artistName}</span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
