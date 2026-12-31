import {useEffect, useRef, useState} from "react";
import {IoPause, IoPlay} from "react-icons/io5";
import {toast} from "react-toastify";
import {
    Button, Card, Container, CoverImage, FieldError, IconButton, Pagination, Pill, SearchInput, Table, formatDuration,
} from "../../../ui";
import {PageHeader} from "../DashboardParts";
import * as genreService from "../../../core/services/GenreService";
import * as importService from "../../../core/services/ImportService";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";

// BE trả mỗi trang 20 bài; ít hơn là trang cuối.
const PAGE_SIZE = 20;

function JamendoImport() {
    const {isPlayingSong, toggleIsPlayingSong} = usePlayMusic();
    const [input, setInput] = useState("");
    // Từ khoá và trang (tính từ 1) của lần tìm đang hiển thị.
    const [search, setSearch] = useState(null);
    const [tracks, setTracks] = useState([]);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState(null);
    const [importError, setImportError] = useState(null);
    const [genres, setGenres] = useState([]);
    const [genreIds, setGenreIds] = useState([]);
    // jamendoId → tên bài: giữ được lựa chọn khi sang trang khác.
    const [selected, setSelected] = useState({});
    const [importing, setImporting] = useState(false);
    const [result, setResult] = useState(null);
    const [previewId, setPreviewId] = useState(null);
    const audioRef = useRef(null);
    // Chỉ nhận kết quả của lần tìm mới nhất.
    const searchRequest = useRef(0);
    // Chặn bấm đúp: state chưa kịp cập nhật giữa hai lần bấm liền nhau.
    const importLock = useRef(false);
    const selectedIds = Object.keys(selected);

    useEffect(() => {
        genreService.getAllGenre().then(setGenres);
    }, []);

    // Rời trang thì dừng nghe thử.
    useEffect(() => {
        const audio = audioRef.current;
        return () => audio.pause();
    }, []);

    const stopPreview = () => {
        audioRef.current.pause();
        setPreviewId(null);
    }

    // Thẻ <audio> riêng của trang: không đụng tới hàng đợi của bộ phát chung.
    const togglePreview = (track) => {
        if (previewId === track.jamendoId) return stopPreview();
        if (isPlayingSong) toggleIsPlayingSong(false);
        const audio = audioRef.current;
        audio.src = track.audioUrl;
        setPreviewId(track.jamendoId);
        audio.play().catch((e) => {
            // AbortError: bị ngắt vì dừng hoặc chuyển sang bài khác.
            if (e?.name !== "AbortError") failPreview();
        });
    }

    const failPreview = () => {
        setPreviewId(null);
        toast.error("Không phát được bài này", {toastId: "preview-error"});
    }

    const loadTracks = async (q, page) => {
        const request = ++searchRequest.current;
        stopPreview();
        setSearch({q, page});
        setTracks([]);
        setSearchError(null);
        setSearching(true);
        try {
            const found = await importService.searchJamendo(q, page - 1);
            if (request !== searchRequest.current) return;
            setTracks(found);
        } catch (e) {
            if (request !== searchRequest.current) return;
            setSearchError(e.message);
        }
        setSearching(false);
    }

    const handleSearch = (event) => {
        event.preventDefault();
        setSelected({});
        setResult(null);
        setImportError(null);
        loadTracks(input.trim(), 1);
    }

    const toggleTrack = (track) => {
        setSelected((prev) => {
            const next = {...prev};
            if (track.jamendoId in next) delete next[track.jamendoId];
            else next[track.jamendoId] = track.title;
            return next;
        });
    }

    const toggleGenre = (genreId) => {
        setGenreIds((prev) => prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId]);
    }

    const handleImport = async () => {
        if (importLock.current) return;
        importLock.current = true;
        setImporting(true);
        setImportError(null);
        setResult(null);
        const sent = selected;
        try {
            const response = await importService.importJamendo(Object.keys(sent), genreIds);
            const failedIds = response.failed.map((f) => f.trackId);
            const done = new Set(Object.keys(sent).filter((id) => !failedIds.includes(id)));
            setResult({
                ...response,
                failed: response.failed.map((f) => ({...f, title: sent[f.trackId] || f.trackId})),
            });
            // Bài đã vào hệ thống thì khoá và bỏ chọn; bài lỗi vẫn chọn để thử lại.
            setTracks((prev) => prev.map((t) => done.has(t.jamendoId) ? {...t, alreadyImported: true} : t));
            setSelected((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !done.has(id))));
        } catch (e) {
            setImportError(e.message);
        }
        importLock.current = false;
        setImporting(false);
    }

    const columns = [
        {
            key: 'select',
            title: '',
            render: (row) => (
                <input type="checkbox" aria-label={`Chọn ${row.title}`} className="cursor-pointer disabled:cursor-not-allowed"
                       disabled={row.alreadyImported} checked={row.jamendoId in selected} onChange={() => toggleTrack(row)}/>
            ),
        },
        {
            key: 'image',
            title: 'Ảnh',
            render: (row) => <CoverImage src={row.imageUrl} alt="" className="h-10 w-10 rounded-lg"/>,
        },
        {key: 'title', title: 'Tên bài hát'},
        {key: 'artistName', title: 'Nghệ sĩ'},
        {key: 'albumName', title: 'Album', render: (row) => row.albumName || "—"},
        {key: 'duration', title: 'Thời lượng', render: (row) => <span className="tabular-nums">{formatDuration(row.durationSec)}</span>},
        {
            key: 'license',
            title: '',
            render: (row) => row.licenseUrl
                ? <a href={row.licenseUrl} target="_blank" rel="noreferrer" className="font-semibold text-acc-text">Giấy phép</a>
                : "—",
        },
        {
            key: 'imported',
            title: '',
            render: (row) => row.alreadyImported ? <Pill size="sm" variant="soft" className="whitespace-nowrap">Đã có</Pill> : null,
        },
        {
            key: 'preview',
            title: 'Nghe thử',
            align: 'center',
            render: (row) => {
                const playing = previewId === row.jamendoId;
                return (
                    <IconButton label={`${playing ? "Dừng nghe thử" : "Nghe thử"} ${row.title}`} size={36}
                                variant={playing ? "accent" : "soft"} disabled={!row.audioUrl} onClick={() => togglePreview(row)}>
                        {playing ? <IoPause aria-hidden="true"/> : <IoPlay aria-hidden="true"/>}
                    </IconButton>
                );
            },
        },
    ];

    // Không biết tổng số trang: còn trang sau khi trang hiện tại đầy.
    const totalPages = search && (tracks.length < PAGE_SIZE ? search.page : search.page + 1);

    return (
        <Container>
            <PageHeader title="Nhập từ Jamendo"/>
            <audio ref={audioRef} data-testid="preview-audio" onEnded={() => setPreviewId(null)}/>
            <Card className="flex flex-col gap-5">
                <form onSubmit={handleSearch} role="search" className="flex flex-wrap items-center gap-3">
                    <SearchInput wrapperClassName="bg-soft max-w-[400px]" aria-label="Tìm trên Jamendo"
                                 placeholder="Tên bài hát, nghệ sĩ ..." value={input} onChange={(e) => setInput(e.target.value)}/>
                    <Button type="submit" variant="soft">Tìm</Button>
                </form>
                <fieldset className="m-0 flex flex-wrap items-center gap-x-5 gap-y-2 border-0 p-0">
                    <legend className="mb-2 p-0 text-sm font-semibold text-ink">Thể loại</legend>
                    {genres.map((genre) => (
                        <label key={genre.genreId} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                            <input type="checkbox" checked={genreIds.includes(genre.genreId)} onChange={() => toggleGenre(genre.genreId)}/>
                            {genre.genreName}
                        </label>
                    ))}
                </fieldset>
                <div>
                    <Button disabled={importing || selectedIds.length === 0} onClick={handleImport}>Nhập ({selectedIds.length})</Button>
                </div>
                {importError && <FieldError className="text-sm">{importError}</FieldError>}
                <div role="status" className="text-sm text-ink empty:hidden">
                    {result && (
                        <>
                            <p className="m-0 font-semibold">Đã thêm {result.created} · Bỏ qua {result.skipped} · Lỗi {result.failed.length}</p>
                            {result.failed.length > 0 && (
                                <ul className="mb-0 mt-2 text-down">
                                    {result.failed.map((f) => <li key={f.trackId}>{f.title}: {f.reason}</li>)}
                                </ul>
                            )}
                        </>
                    )}
                </div>
                {searchError && <FieldError className="text-sm">{searchError}</FieldError>}
                {search && !searchError && (
                    <Table columns={columns} data={tracks} rowKey="jamendoId" empty={searching ? "Đang tìm…" : "Không có kết quả"}/>
                )}
                {search && !searching && (
                    <Pagination page={search.page} totalPages={totalPages} onChange={(page) => loadTracks(search.q, page)}/>
                )}
            </Card>
        </Container>
    );
}

export default JamendoImport;
