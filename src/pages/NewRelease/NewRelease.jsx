import React from "react";
import {Link, useParams, useSearchParams} from "react-router-dom";
import {useCachedList} from "../../core/cache/cachedList";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as songService from "../../core/services/SongService";
import * as albumService from "../../core/services/AlbumService";
import {FavoriteButton} from "../../components/Favorite/FavoriteButton";
import SongCard from "../../components/SongCard/SongCard";
import {Heading, MediaCard, Pill} from "../../ui";
import {albumCoverOf} from "../../utils/albumCover";
import {playFromList} from "../../utils/playFromList";

const NATIONALS = [["", "Tất cả"], ["Việt Nam", "Việt Nam"], ["Âu Mỹ", "Âu Mỹ"], ["Hàn Quốc", "Hàn Quốc"], ["Nhật Bản", "Nhật Bản"]];

export default function NewRelease() {
    const play = usePlayMusic();
    const {option} = useParams();
    // Quốc gia nằm trên địa chỉ để quay lại trang vẫn đúng bộ lọc.
    const [params, setParams] = useSearchParams();
    const national = params.get("national") || "";
    const setNational = (value) => setParams(value ? {national: value} : {}, {replace: true});
    // Chỉ "albums" là tab Album; mọi giá trị khác (songs, song cũ...) là tab Bài hát.
    const isSongs = option !== "albums";
    const list = useCachedList(`${isSongs ? "new-songs" : "new-albums"}:${national}`,
        () => (isSongs ? songService.getNewSongsRelease(national) : albumService.getAllNewAlbumsRelease(national)));
    const query = params.toString() && `?${params}`;

    const playAlbum = (album) => {
        if (!album.songs?.length) return;
        playFromList(play, album.songs, 0);
    };

    const tab = (active) => `rounded-full px-5 py-2 text-sm font-bold no-underline ${active ? "bg-acc text-on-acc" : "bg-soft text-ink"}`;

    return (
        <div className="flex flex-col gap-6 px-4 pb-6 md:px-0">
            <Heading level={1} className="m-0">Mới phát hành</Heading>
            <div className="flex gap-2">
                <Link to={`/new-release/songs${query}`} className={tab(isSongs)}>Bài hát</Link>
                <Link to={`/new-release/albums${query}`} className={tab(!isSongs)}>Album</Link>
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
                    {list.map((song, index) => (
                        <SongCard key={song.songId ?? index} songList={list} song={song} index={index} rank={index + 1} showYear/>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                    {list.map((album, index) => (
                        <MediaCard key={album.albumId ?? index} image={albumCoverOf(album)} title={album.title}
                                   subtitle={[album.artists?.map((a) => a.artistName).join(", "), album.releaseDate?.slice(0, 4)].filter(Boolean).join(" · ")}
                                   to={`/albums/${album.albumId}`} onPlay={album.songs?.length ? () => playAlbum(album) : undefined}
                                   action={<FavoriteButton kind="album" item={album}/>}/>
                    ))}
                </div>
            )}
        </div>
    );
}
