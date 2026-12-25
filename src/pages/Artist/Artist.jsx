import React, {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import * as artistService from "../../core/services/ArtistService";
import SongCard from "../../components/SongCard/SongCard";
import {albumCoverOf} from "../../utils/albumCover";
import {totalListens} from "../../utils/listens";
import {htmlToText} from "../../utils/richText";
import {Card, CutFrame, Glass, Grid, Heading, MediaCard, Num, Pill, Text} from "../../ui";

export function Artist() {
    const {artistName} = useParams();
    const [artist, setArtist] = useState({});

    useEffect(() => {
        let alive = true;
        artistService.getArtistByArtistName(artistName).then((a) => {
            if (alive) setArtist(a || {});
        });
        return () => {
            alive = false;
        };
    }, [artistName]);

    const songs = Array.isArray(artist.songs) ? artist.songs : [];
    const albums = Array.isArray(artist.albums) ? artist.albums : [];
    const maxListens = Math.max(0, ...songs.map(totalListens));

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <CutFrame
                data-testid="artist-hero"
                src={artist.avatar}
                alt={artist.artistName || ""}
                className="h-[420px] rounded-[40px] md:h-[480px]"
                corners={{
                    tl: {
                        w: 150, h: 64, r: 30,
                        children: (
                            <Link to="/" className="inline-flex h-full items-center justify-center rounded-full bg-soft px-4 text-sm font-bold text-ink no-underline">
                                Trang chủ
                            </Link>
                        ),
                    },
                    bl: {
                        w: 270, h: 170, r: 30,
                        children: (
                            <div className="flex h-full flex-col justify-between p-3">
                                <div className="flex items-end gap-4">
                                    <div>
                                        <Num size="lg" data-testid="artist-songs-count" className="block">{songs.length}</Num>
                                        <Text as="div" size="xs" muted className="mt-1">bài hát</Text>
                                    </div>
                                    <div>
                                        <Num size="md" data-testid="artist-albums-count" className="block">{albums.length}</Num>
                                        <Text as="div" size="xs" muted className="mt-1">album</Text>
                                    </div>
                                </div>
                                <div><Pill variant="accent">Nghệ sĩ</Pill></div>
                            </div>
                        ),
                    },
                }}
            >
                <Glass className="absolute bottom-[190px] left-4 right-4 z-[1] rounded-[28px] p-4 md:bottom-5 md:left-[290px] md:right-auto md:max-w-[55%] md:p-5">
                    <div className="text-xs font-bold tracking-wide">NGHỆ SĨ</div>
                    <h1 className="m-0 mt-1 truncate text-3xl font-black md:text-5xl">{artist.artistName}</h1>
                </Glass>
            </CutFrame>

            {artist.biography && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Về {artist.artistName}</Heading>
                    <Card className="rounded-[30px]">
                        {/* Hiện dạng chữ thuần (giữ xuống dòng), không chèn HTML từ API vào trang. */}
                        <div data-testid="artist-bio" className="m-0 whitespace-pre-line text-ink">{htmlToText(artist.biography)}</div>
                    </Card>
                </section>
            )}

            {songs.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Bài hát nổi bật</Heading>
                    <Card className="rounded-[30px] p-3">
                    <div className="grid grid-cols-1 gap-1 md:grid-cols-2">
                        {songs.map((song, index) => (
                            <SongCard key={song.songId ?? index} songList={artist.songs} song={song} index={index}
                                      showListens maxListens={maxListens} listens={totalListens(song)}/>
                        ))}
                    </div>
                    </Card>
                </section>
            )}

            {albums.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Album</Heading>
                    <Grid className="grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                        {albums.map((album, index) => (
                            <MediaCard key={album.albumId ?? index} image={albumCoverOf(album)} title={album.title}
                                       subtitle={album.provide} to={`/albums/${album.albumId}`}/>
                        ))}
                    </Grid>
                </section>
            )}
        </div>
    );
}
