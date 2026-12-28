import React, {useEffect, useRef, useState} from 'react';
import useDebounce from "../../hooks/UseDebounce";
import * as searchService from "../../core/services/SearchService";
import * as catalogService from "../../core/services/CatalogService";
import * as songService from "../../core/services/SongService";
import * as artistService from "../../core/services/ArtistService";
import {useAuth} from "../../core/contexts/AuthContext";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {Link, useNavigate} from "react-router-dom";
import {toast} from "react-toastify";
import {CoverImage, Modal, SearchInput, cn} from "../../ui";
import {LOGIN_MESSAGE, PLAY_FAILED_MESSAGE, addTrackErrorMessage} from "../../utils/catalogErrors";
import {playSongNow} from "../../utils/playSongNow";
import {totalListens} from "../../utils/listens";
import CatalogTrackList, {ROW, RowSpinner} from "../Catalog/CatalogTrackList";

const searchLink = (search) =>
    search.type === 'album' ? `/albums/${search.searchId}` :
        `/artists/${encodeURIComponent(search.searchTitle)}`;

const SearchRowContent = ({search}) => (
    <>
        <CoverImage src={search.coverImageUrl} alt=""
                    className={cn("h-10 w-10 shrink-0", search.type === 'artist' ? "rounded-full" : "rounded-xl")}/>
        <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{search?.searchTitle}</span>
            {search.artists && search.artists.length > 0 &&
                <span className="block truncate text-xs text-muted">
                    {search.artists.map((artist) => artist.artistName).join(", ")}
                </span>}
        </span>
    </>
);

const CatalogSkeleton = () => (
    <div data-testid="catalog-skeleton" aria-hidden="true" className="mt-2 flex flex-col gap-1">
        {[0, 1, 2].map((i) => (
            <div key={i} className="flex animate-pulse items-center gap-3 px-2 py-2">
                <span className="h-10 w-10 shrink-0 rounded-xl bg-line"/>
                <span className="flex flex-1 flex-col gap-2">
                    <span className="h-3 w-1/2 rounded-full bg-line"/>
                    <span className="h-3 w-1/3 rounded-full bg-line"/>
                </span>
            </div>
        ))}
    </div>
);

const ARTIST_TOP = 5;

/** Tìm kiếm: mở từ TopBar; searchValue là chữ người dùng đã gõ trước khi modal mở. */
const ModalSearch = ({isOpen, onClose, searchValue = ""}) => {
    const [searchTerm, setSearchTerm] = useState("");
    // keyword: từ khoá đã cho ra danh sách này.
    const [searchResult, setSearchResult] = useState({keyword: "", items: []});
    const searchList = searchResult.items;
    // Bài của nghệ sĩ tìm thấy; name để không hiện nhầm bài của nghệ sĩ trước.
    const [artistSongs, setArtistSongs] = useState({name: null, songs: []});
    const [catalog, setCatalog] = useState({loading: false, items: []});
    // Dòng đang lấy bài: "db-{songId}", "ar-{songId}" (mục của nghệ sĩ) hoặc "it-{itunesTrackId}".
    const [busy, setBusy] = useState(null);
    const inputRef = useRef(null);
    // Chặn bấm chồng khi đang lấy một bài (state chưa kịp cập nhật giữa hai lần bấm).
    const busyRef = useRef(false);
    // Tăng mỗi lần modal đóng/mở: bài lấy xong sau đó thì bỏ, không đụng tới hàng đợi đang phát.
    const sessionRef = useRef(0);

    const {status} = useAuth();
    // Đọc qua ref: sau await phải thấy hàng đợi và bộ phát của lần render mới nhất.
    const playRef = useRef(null);
    playRef.current = usePlayMusic();
    const navigate = useNavigate();

    const debouncedSearchTerm = useDebounce(searchTerm, 600);
    const catalogKeyword = debouncedSearchTerm.trim();

    useEffect(() => {
        if (!isOpen) return undefined;
        setSearchTerm(searchValue || "");
        // Modal đưa focus vào hộp thoại sau khi mount; đợi một nhịp rồi focus ô nhập.
        const id = setTimeout(() => inputRef.current && inputRef.current.focus(), 0);
        return () => clearTimeout(id);
    }, [isOpen, searchValue]);

    useEffect(() => () => {
        sessionRef.current += 1;
    }, [isOpen]);

    useEffect(() => {
        let stale = false;
        const fetchSearches = async () => {
            if (debouncedSearchTerm) {
                const temp = await searchService.getSearchList(debouncedSearchTerm);
                if (!stale) setSearchResult({keyword: debouncedSearchTerm, items: temp});
            }
        }
        fetchSearches();
        return () => {
            stale = true;
        };
    }, [debouncedSearchTerm]);

    // Chỉ nghệ sĩ đầu tiên, và chỉ khi danh sách đúng là của từ khoá đang tìm.
    const artist = searchTerm && searchResult.keyword === debouncedSearchTerm
        ? searchList?.find((item) => item.type === 'artist')
        : undefined;
    const artistName = artist?.searchTitle;

    useEffect(() => {
        if (!isOpen || !artistName) return undefined;
        let stale = false;
        artistService.getArtistByArtistName(artistName).then((found) => {
            if (stale) return;
            const songs = [...(found?.songs || [])]
                .sort((a, b) => totalListens(b) - totalListens(a))
                .slice(0, ARTIST_TOP);
            setArtistSongs({name: artistName, songs});
        });
        return () => {
            stale = true;
        };
    }, [isOpen, artistName]);

    useEffect(() => {
        if (catalogKeyword.length < 2) {
            setCatalog({loading: false, items: []});
            return undefined;
        }
        let stale = false;
        setCatalog({loading: true, items: []});
        searchService.searchCatalog(catalogKeyword).then((items) => {
            if (!stale) setCatalog({loading: false, items});
        });
        return () => {
            stale = true;
        };
    }, [catalogKeyword]);

    const handleClose = () => {
        onClose(false);
    }

    const playSong = (song) => {
        playSongNow(playRef.current, song);
        handleClose();
    };

    const fetchAndPlay = async (key, fetchSong) => {
        if (busyRef.current) return;
        busyRef.current = true;
        setBusy(key);
        const session = sessionRef.current;
        try {
            const song = await fetchSong();
            if (session !== sessionRef.current) return;
            if (song?.songId) playSong(song);
            else toast.error(PLAY_FAILED_MESSAGE);
        } catch (e) {
            toast.error(addTrackErrorMessage(e));
        } finally {
            busyRef.current = false;
            setBusy(null);
        }
    };

    const playDbSong = (songId, key = `db-${songId}`) => fetchAndPlay(key, () => songService.getSongById(songId));

    const addAndPlay = (itunesTrackId) => {
        // Đang kiểm tra đăng nhập: chưa biết là khách, bỏ qua lần bấm.
        if (status === "loading") return;
        // Chỉ khách thật mới sang /login. "error" (không hỏi được máy chủ) vẫn thử: cookie có thể còn,
        // máy chủ trả 401 thì addTrackErrorMessage báo đăng nhập.
        if (status === "guest") {
            toast.info(LOGIN_MESSAGE);
            handleClose();
            navigate("/login");
            return;
        }
        fetchAndPlay(`it-${itunesTrackId}`, () => catalogService.addTrack(itunesTrackId));
    };

    const topSongs = artistName && artistSongs.name === artistName ? artistSongs.songs : [];
    const showCatalog = searchTerm.trim().length >= 2 && (catalog.loading || catalog.items.length > 0);

    return (
        <Modal open={isOpen} onClose={onClose} label="Tìm kiếm" size="lg"
               className="self-start overflow-hidden sm:mt-[8vh] sm:max-h-[calc(100%-8vh)]">
            <SearchInput ref={inputRef} aria-label="Tìm kiếm" value={searchTerm}
                         wrapperClassName="bg-soft shrink-0"
                         placeholder="Tìm kiếm bài hát, nghệ sĩ, lời bài hát..."
                         onChange={(e) => setSearchTerm(e.target.value)}/>
            {/* Ô tìm đứng yên, phần kết quả tự cuộn. */}
            <div data-testid="search-results" className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2">
            {searchTerm && searchList && searchList.length > 0 && (
                <>
                    <h4 className="m-0 mt-5 text-sm font-bold text-ink">Từ khoá liên quan</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {searchList.map((keyword, index) => (
                            <button key={index} type="button" title={keyword.searchTitle}
                                    onClick={() => setSearchTerm(keyword.searchTitle)}
                                    className="cursor-pointer rounded-full border-0 bg-soft px-3 py-1 text-xs font-semibold text-muted hover:text-ink">
                                {keyword.searchTitle}
                            </button>
                        ))}
                    </div>
                    <ul className="m-0 mt-4 flex list-none flex-col gap-1 border-0 border-t border-solid border-line p-0 pt-3">
                        {searchList.map((search, index) => (
                            <li key={index}>
                                {search.type === 'song' ? (
                                    <button type="button" className={ROW} disabled={busy !== null}
                                            onClick={() => playDbSong(search.searchId)}>
                                        <SearchRowContent search={search}/>
                                        {busy === `db-${search.searchId}` && <RowSpinner/>}
                                    </button>
                                ) : (
                                    <Link to={searchLink(search)} onClick={handleClose}
                                          className="flex items-center gap-3 rounded-card px-2 py-2 text-ink no-underline hover:bg-soft">
                                        <SearchRowContent search={search}/>
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {topSongs.length > 0 && (
                <section className="mt-4 border-0 border-t border-solid border-line pt-3">
                    <div className="flex items-baseline justify-between gap-3">
                        <h4 className="m-0 min-w-0 truncate text-sm font-bold text-ink">Bài hát của {artistName}</h4>
                        <Link to={searchLink(artist)} onClick={handleClose}
                              className="shrink-0 text-xs font-semibold text-muted hover:text-ink">
                            Xem tất cả
                        </Link>
                    </div>
                    <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                        {topSongs.map((song) => (
                            <li key={song.songId}>
                                <button type="button" className={ROW} disabled={busy !== null}
                                        onClick={() => playDbSong(song.songId, `ar-${song.songId}`)}>
                                    <SearchRowContent search={{
                                        type: 'song', searchTitle: song.title,
                                        coverImageUrl: song.coverImageUrl, artists: song.artists,
                                    }}/>
                                    {busy === `ar-${song.songId}` && <RowSpinner/>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {showCatalog && (
                <section className="mt-4 border-0 border-t border-solid border-line pt-3">
                    <h4 className="m-0 text-sm font-bold text-ink">Thêm từ kho nhạc</h4>
                    {catalog.loading ? <CatalogSkeleton/> : (
                        <CatalogTrackList tracks={catalog.items} busy={busy} onAdd={addAndPlay} className="mt-2"/>
                    )}
                </section>
            )}
            </div>
        </Modal>
    );
};

export default ModalSearch;
