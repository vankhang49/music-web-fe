import React, {useEffect, useRef, useState} from 'react';
import useDebounce from "../../hooks/UseDebounce";
import * as searchService from "../../core/services/SearchService";
import {Link} from "react-router-dom";
import {CoverImage, Modal, SearchInput, cn} from "../../ui";

const searchLink = (search) =>
    search.type === 'album' ? `/albums/${search.searchId}` :
        search.type === 'song' ? `/albums/${search.searchId}` :
            `/artists/${encodeURIComponent(search.searchTitle)}`;

/** Tìm kiếm: mở từ TopBar; searchValue là chữ người dùng đã gõ trước khi modal mở. */
const ModalSearch = ({isOpen, onClose, searchValue = ""}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [searchList, setSearchList] = useState([]);
    const inputRef = useRef(null);

    const debouncedSearchTerm = useDebounce(searchTerm, 500);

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

    const handleClose = () => {
        onClose(false);
    }

    return (
        <Modal open={isOpen} onClose={onClose} label="Tìm kiếm" size="lg" className="self-start sm:mt-[8vh]">
            <SearchInput ref={inputRef} aria-label="Tìm kiếm" value={searchTerm}
                         wrapperClassName="bg-soft"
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
                                <Link to={searchLink(search)} onClick={handleClose}
                                      className="flex items-center gap-3 rounded-card px-2 py-2 text-ink no-underline hover:bg-soft">
                                    <CoverImage src={search.coverImageUrl} alt=""
                                                className={cn("h-10 w-10 shrink-0", search.type === 'artist' ? "rounded-full" : "rounded-xl")}/>
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-bold">{search?.searchTitle}</span>
                                        {search.artists && search.artists.length > 0 &&
                                            <span className="block truncate text-xs text-muted">
                                                {search.artists.map((artist) => artist.artistName).join(", ")}
                                            </span>}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Modal>
    );
};

export default ModalSearch;
