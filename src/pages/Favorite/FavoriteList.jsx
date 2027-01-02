import React, {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import * as songService from "../../core/services/SongService";
import * as albumService from "../../core/services/AlbumService";
import * as artistService from "../../core/services/ArtistService";
import AlbumCard from "../../components/AlbumAndPlayListCard/AlbumCard";
import SongCard from "../../components/SongCard/SongCard";
import {favorites} from "../../core/favorites/favorites";
import {Avatar, Heading, Pill} from "../../ui";

export function FavoriteList() {
    const [favoriteSongs, setFavoriteSongs] = useState([]);
    const [favoriteAlbums, setFavoriteAlbums] = useState([]);
    const [favoriteArtists, setFavoriteArtists] = useState([]);
    const {removed} = favorites.song.useStore();
    const {removed: removedAlbums} = favorites.album.useStore();
    const [numberSelected, setNumberSelected] = useState(0);

    useEffect(() => {
        let alive = true;
        artistService.getAllFavoriteArtists('', 'DESC', 0, 9).then((t) => {
            if (alive) setFavoriteArtists(t?.content || []);
        });
        return () => {
            alive = false;
        };
    }, []);

    useEffect(() => {
        let alive = true;
        const load = async () => {
            if (numberSelected === 0) {
                const t = await songService.getAllFavoriteSongs('', 'DESC', 0, 100);
                if (alive) setFavoriteSongs(t?.content || []);
            } else {
                const t = await albumService.getAllFavoriteAlbums('', 'DESC', 0, 100);
                if (alive) setFavoriteAlbums(t?.content || []);
            }
        };
        load().catch(console.error);
        return () => {
            alive = false;
        };
    }, [numberSelected]);

    return (
        <div className="flex flex-col gap-8 px-4 pb-6 md:px-0">
            <Heading level={1} className="m-0">Yêu thích</Heading>
            {favoriteArtists.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Nghệ sĩ</Heading>
                    <div className="flex gap-4 overflow-x-auto pb-2">
                        {favoriteArtists.map((artist, index) => (
                            <Link key={artist.artistId ?? index} to={`/artists/${encodeURIComponent(artist.artistName)}`}
                                  className="flex w-28 shrink-0 flex-col items-center gap-2 text-ink no-underline">
                                <Avatar src={artist.avatar} name={artist.artistName} alt={artist.artistName} size={96}/>
                                <span className="max-w-full truncate text-sm font-bold">{artist.artistName}</span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
            <div role="tablist" aria-label="Loại yêu thích" className="flex gap-2">
                {["Bài hát", "Album"].map((label, i) => (
                    <Pill key={label} as="button" role="tab" aria-selected={numberSelected === i}
                          variant={numberSelected === i ? "accent" : "soft"}
                          className="cursor-pointer border-0" onClick={() => setNumberSelected(i)}>
                        {label}
                    </Pill>
                ))}
            </div>
            {numberSelected === 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {favoriteSongs.map((song, index) => !removed.has(song.songId) && (
                        <SongCard key={song.songId ?? index} songList={favoriteSongs} song={song} index={index}/>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                    {favoriteAlbums.map((album, index) => !removedAlbums.has(album.albumId) && (
                        <AlbumCard key={album.albumId ?? index} album={album}/>
                    ))}
                </div>
            )}
        </div>
    );
}
