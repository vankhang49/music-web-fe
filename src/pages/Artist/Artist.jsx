import React, {useEffect, useRef, useState} from "react";
import {Link, useNavigate, useParams} from "react-router-dom";
import {toast} from "react-toastify";
import * as artistService from "../../core/services/ArtistService";
import * as searchService from "../../core/services/SearchService";
import * as catalogService from "../../core/services/CatalogService";
import {useAuth} from "../../core/contexts/AuthContext";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {FavoriteButton} from "../../components/Favorite/FavoriteButton";
import SongCard from "../../components/SongCard/SongCard";
import CatalogTrackList, {CatalogSkeleton} from "../../components/Catalog/CatalogTrackList";
import {LOGIN_MESSAGE, PLAY_FAILED_MESSAGE, addTrackErrorMessage} from "../../utils/catalogErrors";
import {playSongNow} from "../../utils/playSongNow";
import {setContinuation} from "../../core/player/catalogAutofill";
import {albumCoverOf} from "../../utils/albumCover";
import {totalListens} from "../../utils/listens";
import {htmlToText} from "../../utils/richText";
import {Card, CutFrame, Glass, Grid, Heading, MediaCard, Num, Pill, Text} from "../../ui";

export function Artist() {
    const {artistName} = useParams();
    const [artist, setArtist] = useState({});
    // Bài trong kho chưa có trong máy; name để không hiện nhầm danh sách của nghệ sĩ trước.
    const [catalog, setCatalog] = useState({name: null, loading: false, items: []});
    // Dòng đang lấy bài: "it-{itunesTrackId}".
    const [busy, setBusy] = useState(null);
    const busyRef = useRef(false);
    // Tăng khi đổi nghệ sĩ hoặc rời trang: bài lấy xong sau đó thì bỏ.
    const sessionRef = useRef(0);

    const {status} = useAuth();
    // Đọc qua ref: sau await phải thấy hàng đợi và bộ phát của lần render mới nhất.
    const playRef = useRef(null);
    playRef.current = usePlayMusic();
    // Bài của nghệ sĩ (trong kho) mới nhất, để xếp tiếp sau bài vừa thêm.
    const artistSongsRef = useRef([]);
    artistSongsRef.current = Array.isArray(artist.songs) ? artist.songs : [];
    // Các bài kho nhạc đang hiện, để tự nối vào hàng đợi khi sắp hết.
    const catalogItemsRef = useRef([]);
    catalogItemsRef.current = catalog.name === artistName ? catalog.items : [];
    const navigate = useNavigate();

    useEffect(() => {
        let alive = true;
        artistService.getArtistByArtistName(artistName).then((a) => {
            if (alive) setArtist(a || {});
        });
        return () => {
            alive = false;
        };
    }, [artistName]);

    useEffect(() => {
        let alive = true;
        // Lời thêm bài của nghệ sĩ trước (nếu còn chạy) không được khoá trang này.
        busyRef.current = false;
        setBusy(null);
        setCatalog({name: artistName, loading: true, items: []});
        searchService.searchCatalogByArtist(artistName).then((items) => {
            if (alive) setCatalog({name: artistName, loading: false, items});
        });
        return () => {
            alive = false;
            sessionRef.current += 1;
        };
    }, [artistName]);

    const addAndPlay = async (itunesTrackId) => {
        // Đang kiểm tra đăng nhập: chưa biết là khách, bỏ qua lần bấm.
        if (status === "loading" || busyRef.current) return;
        if (status === "guest") {
            toast.info(LOGIN_MESSAGE);
            navigate("/login");
            return;
        }
        busyRef.current = true;
        setBusy(`it-${itunesTrackId}`);
        const session = sessionRef.current;
        try {
            const song = await catalogService.addTrack(itunesTrackId);
            if (session !== sessionRef.current) return;
            if (!song?.songId) {
                toast.error(PLAY_FAILED_MESSAGE);
                return;
            }
            setCatalog((c) => ({...c, items: c.items.filter((t) => t.itunesTrackId !== itunesTrackId)}));
            const queue = playSongNow(playRef.current, song, artistSongsRef.current);
            if (queue) setContinuation(queue, catalogItemsRef.current.filter((t) => t.itunesTrackId !== itunesTrackId));
            // Tải lại để bài vừa thêm lên "Bài hát nổi bật"; lỗi (trả {}) thì giữ dữ liệu đang có.
            const fresh = await artistService.getArtistByArtistName(artistName);
            if (session === sessionRef.current && fresh?.artistName) setArtist(fresh);
        } catch (e) {
            if (session === sessionRef.current) toast.error(addTrackErrorMessage(e));
        } finally {
            // Phiên cũ thì không đụng tới busy: có thể trang mới đang thêm bài khác.
            if (session === sessionRef.current) {
                busyRef.current = false;
                setBusy(null);
            }
        }
    };

    // Chưa có kết quả đúng của nghệ sĩ đang xem thì coi là đang tải.
    const catalogLoading = catalog.name !== artistName || catalog.loading;
    const tracks = catalogLoading ? [] : catalog.items;
    const songs = Array.isArray(artist.songs) ? artist.songs : [];
    const albums = Array.isArray(artist.albums) ? artist.albums : [];
    const maxListens = Math.max(0, ...songs.map(totalListens));
    // Ảnh nghệ sĩ có thể là link chết: CoverImage thử lần lượt, lỗi thì sang ảnh album rồi ảnh bài hát.
    const banner = [artist.avatar, albumCoverOf(albums[0]), songs[0]?.coverImageUrl];

    return (
        <div className="flex flex-col gap-10 px-4 pb-6 md:px-0">
            <CutFrame
                data-testid="artist-hero"
                src={banner}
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

            {(catalogLoading || tracks.length > 0) && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Thêm từ kho nhạc</Heading>
                    <Card className="rounded-[30px] p-3">
                        {catalogLoading ? <CatalogSkeleton/> : (
                            <CatalogTrackList tracks={tracks} busy={busy} onAdd={addAndPlay}/>
                        )}
                    </Card>
                </section>
            )}

            {albums.length > 0 && (
                <section>
                    <Heading level={2} className="m-0 mb-4">Album</Heading>
                    <Grid className="grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                        {albums.map((album, index) => (
                            <MediaCard key={album.albumId ?? index} image={albumCoverOf(album)} title={album.title}
                                       subtitle={album.provide} to={`/albums/${album.albumId}`}
                                       action={<FavoriteButton kind="album" item={album}/>}/>
                        ))}
                    </Grid>
                </section>
            )}
        </div>
    );
}
