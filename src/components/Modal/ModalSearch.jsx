import React, {useEffect, useRef, useState} from 'react';
import useDebounce from "../../hooks/UseDebounce";
import * as searchService from "../../core/services/SearchService";
import * as catalogService from "../../core/services/CatalogService";
import * as songService from "../../core/services/SongService";
import {useAuth} from "../../core/contexts/AuthContext";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {Link, useNavigate} from "react-router-dom";
import {toast} from "react-toastify";
import {CoverImage, Modal, SearchInput, cn} from "../../ui";

const LOGIN_MESSAGE = "Đăng nhập để nghe bài này";
const PLAY_FAILED_MESSAGE = "Không phát được bài này, thử lại sau";
const ADD_ERRORS = {
    401: LOGIN_MESSAGE,
    404: "Chưa tìm được bản phát cho bài này",
    429: "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai",
};

const ROW = "flex w-full items-center gap-3 rounded-card border-0 bg-transparent px-2 py-2 text-left font-[inherit] text-ink no-underline enabled:cursor-pointer enabled:hover:bg-soft";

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

/** Tìm kiếm: mở từ TopBar; searchValue là chữ người dùng đã gõ trước khi modal mở. */
const ModalSearch = ({isOpen, onClose, searchValue = ""}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [searchList, setSearchList] = useState([]);
    const [catalog, setCatalog] = useState({loading: false, items: []});
    const [addingId, setAddingId] = useState(null);
    const inputRef = useRef(null);
    // Chặn bấm chồng khi đang lấy một bài (state chưa kịp cập nhật giữa hai lần bấm).
    const busyRef = useRef(false);

    const {status} = useAuth();
    const {addSongList, changeSongIndex, setAlbumPlaylistId} = usePlayMusic();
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

    useEffect(() => {
        const fetchSearches = async () => {
            if (debouncedSearchTerm) {
                const temp = await searchService.getSearchList(debouncedSearchTerm);
                setSearchList(temp);
            }
        }
        fetchSearches();
    }, [debouncedSearchTerm]);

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
        addSongList([song]);
        changeSongIndex(0);
        setAlbumPlaylistId(null);
        handleClose();
    };

    const playDbSong = async (songId) => {
        if (busyRef.current) return;
        busyRef.current = true;
        const song = await songService.getSongById(songId);
        busyRef.current = false;
        if (song?.songId) playSong(song);
        else toast.error(PLAY_FAILED_MESSAGE);
    };

    const addAndPlay = async (itunesTrackId) => {
        if (status !== "authenticated") {
            toast.info(LOGIN_MESSAGE);
            handleClose();
            navigate("/login");
            return;
        }
        if (busyRef.current) return;
        busyRef.current = true;
        setAddingId(itunesTrackId);
        try {
            playSong(await catalogService.addTrack(itunesTrackId));
        } catch (e) {
            toast.error(ADD_ERRORS[e?.response?.status] || PLAY_FAILED_MESSAGE);
        } finally {
            busyRef.current = false;
            setAddingId(null);
        }
    };

    const showCatalog = searchTerm.trim().length >= 2 && (catalog.loading || catalog.items.length > 0);

    return (
        <Modal open={isOpen} onClose={onClose} label="Tìm kiếm" size="lg" className="self-start sm:mt-[8vh]">
            <SearchInput ref={inputRef} aria-label="Tìm kiếm" value={searchTerm}
                         wrapperClassName="bg-soft shrink-0"
                         placeholder="Tìm kiếm bài hát, nghệ sĩ, lời bài hát..."
                         onChange={(e) => setSearchTerm(e.target.value)}/>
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
                                    <button type="button" className={ROW} disabled={addingId !== null}
                                            onClick={() => playDbSong(search.searchId)}>
                                        <SearchRowContent search={search}/>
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
            {showCatalog && (
                <section className="mt-4 border-0 border-t border-solid border-line pt-3">
                    <h4 className="m-0 text-sm font-bold text-ink">Thêm từ kho nhạc</h4>
                    {catalog.loading ? <CatalogSkeleton/> : (
                        <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                            {catalog.items.map((track) => (
                                <li key={track.itunesTrackId}>
                                    <button type="button" className={ROW} disabled={addingId !== null}
                                            onClick={() => addAndPlay(track.itunesTrackId)}>
                                        <CoverImage src={track.artworkUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold">{track.title}</span>
                                            <span className="block truncate text-xs text-muted">{track.artistName}</span>
                                            <span className="block truncate text-xs text-muted">
                                                {[track.albumTitle, track.releaseYear].filter(Boolean).join(" · ")}
                                            </span>
                                        </span>
                                        {addingId === track.itunesTrackId && (
                                            <span role="status" aria-label="Đang thêm bài"
                                                  className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-solid border-line border-t-[var(--acc)]"/>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}
        </Modal>
    );
};

export default ModalSearch;
