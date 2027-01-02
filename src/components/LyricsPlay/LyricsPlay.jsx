import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {Button, cn, useAudioTime} from "../../ui";
import {toast} from "react-toastify";
import {useAuth} from "../../core/contexts/AuthContext";
import {canAccessDashboard} from "../../utils/useAdminAccess";
import {findLyrics, shareTiming} from "../../core/lyrics/lrclib";
import {alignLine, applyTiming, getOwnTiming, nudge, saveOwnTiming, shiftAt} from "../../core/lyrics/lyricsTiming";
// Còn giữ lớp .audio-card dùng chung với SongCard / trang Nghệ sĩ.
import "./LyricsPlay.css";

const extractLyrics = (htmlLyrics) => {
    if (!htmlLyrics) return [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlLyrics, 'text/html');
    const lyrics = Array.from(doc.querySelectorAll('p')).map(p => p.textContent.trim());
    return lyrics.filter(line => line.length > 0); // Remove empty lines
};

const NO_TIMING = [];
const STEP = 0.5; // giây
// Độ lệch lưu tròn 0,1 giây nên có thể nhích quá vị trí vừa bấm tới 0,05 giây.
const ROUNDING = 0.06;

// Trên điện thoại, ảnh bìa (và video) dính ở đầu màn Đang phát, lấn 14px vào lề: bảng canh dính ngay dưới nó.
const coverBottom = (el) => {
    const cover = el?.closest("[role=dialog]")?.querySelector("[data-sticky-cover]");
    return cover ? cover.offsetHeight - 14 : 0;
};

const formatOffset = (seconds) => `${seconds > 0 ? "+" : ""}${seconds.toFixed(1).replace(".", ",")} giây`;

/**
 * Lời bài hát hiện tại, tô dòng đang hát bằng màu nhấn.
 * Ưu tiên lời trong DB (song.lyrics, HTML); bài chưa có lời thì tìm trên LRCLIB.
 * Lời có mốc thời gian thì chạy theo giây và bấm vào câu nào là tua tới câu đó; không có thì chỉ hiện lời.
 * Mốc của LRCLIB theo bản audio phát hành nên có thể lệch với video: "Lời bị lệch?" mở chế độ canh lời,
 * mỗi câu có thêm nút báo câu đang hát. Người nghe canh thì nhớ trên máy; quản trị viên, trợ lý lưu được cho mọi người.
 */
export function LyricsPlay() {
    const {playSongList, songIndexList, player, toggleIsPlayingSong} = usePlayMusic();
    const {user} = useAuth();
    const {current: currentTime, duration: audioDuration} = useAudioTime();
    const lyricsRef = useRef(null);
    const panelRef = useRef(null);

    const song = playSongList[songIndexList];
    const dbLyrics = extractLyrics(song?.lyrics);
    const songDuration = Number(song?.duration) || audioDuration || 0;
    const needsRemote = Boolean(song) && dbLyrics.length === 0;

    // {key, status: "loading" | "done", result}; key gắn với bài để bỏ kết quả của bài cũ đến muộn.
    const songKey = song ? song.songId ?? song.title : null;
    const [remote, setRemote] = useState({key: null, status: "idle", result: null});

    useEffect(() => {
        if (!needsRemote) return undefined;
        let alive = true;
        setRemote({key: songKey, status: "loading", result: null});
        findLyrics(song, songDuration).then((result) => {
            if (alive) setRemote({key: songKey, status: "done", result});
        });
        return () => {
            alive = false;
        };
        // Chỉ tìm khi đổi bài; kết quả được nhớ theo bài trong findLyrics.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [songKey, needsRemote]);

    const ready = remote.key === songKey && remote.status === "done" && remote.result;
    const shared = (ready && remote.result.timing) || NO_TIMING;
    // Bảng canh của bài đang phát. own: mốc tự canh (undefined: chưa đọc, null: đang theo bản dùng chung).
    const [adjust, setAdjust] = useState({key: null, open: false, own: undefined, undo: []});
    if (adjust.key !== songKey) setAdjust({key: songKey, open: false, own: undefined, undo: []});
    else if (ready && adjust.own === undefined) setAdjust({...adjust, own: getOwnTiming(song, shared)});
    const anchors = adjust.own || shared;
    const [sharing, setSharing] = useState(false);

    const setOwn = (own, undo) => {
        saveOwnTiming(song, shared, own);
        setAdjust({...adjust, own, undo});
    };
    const change = (next) => setOwn(next, [...adjust.undo, adjust.own]);

    const share = async () => {
        setSharing(true);
        try {
            await shareTiming(song, anchors);
            saveOwnTiming(song, shared, null);
            setRemote((r) => (r.key === songKey ? {...r, result: {...r.result, timing: anchors}} : r));
            setAdjust((a) => (a.key === songKey ? {...a, own: null, undo: [], open: false} : a));
            toast.success("Đã lưu, mọi người sẽ thấy lời đã canh");
        } catch (e) {
            // 401: axiosClient đã báo hết phiên.
            if (e?.response?.status !== 401) toast.error(e?.response?.data?.message || "Chưa lưu được, thử lại sau");
        } finally {
            setSharing(false);
        }
    };

    let lines;
    let fromLrclib = false;
    let synced = false;
    if (!needsRemote) {
        lines = dbLyrics.map((content) => ({content}));
    } else if (ready) {
        fromLrclib = true;
        synced = remote.result.synced;
        // at: thời gian gốc; time: sau khi canh.
        const original = remote.result.lines.map((l) => ({at: l.time, time: l.time, content: l.text}));
        lines = synced ? applyTiming(original, anchors) : original;
    } else {
        lines = [];
    }

    let currentLyricIndex = synced ? 0 : -1;
    if (synced) {
        for (let i = 0; i < lines.length; i++) {
            if (currentTime + ROUNDING >= lines[i].time) currentLyricIndex = i;
            else break;
        }
    }

    useEffect(() => {
        const el = lyricsRef.current?.children[currentLyricIndex];
        if (el && typeof el.scrollIntoView === "function") {
            // Câu ở phía trên không được nấp dưới ảnh bìa và bảng canh đang dính.
            const panel = panelRef.current;
            el.style.scrollMarginTop = `${coverBottom(panel) + (adjust.open ? panel.offsetHeight : 0)}px`;
            el.scrollIntoView({behavior: "smooth", block: "nearest"});
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentLyricIndex, lines.length]);

    useLayoutEffect(() => {
        if (panelRef.current) panelRef.current.style.top = `${coverBottom(panelRef.current)}px`;
    });

    if (lines.length === 0) {
        const searching = needsRemote && (remote.key !== songKey || remote.status === "loading");
        return searching
            ? <p role="status" className="m-0 animate-pulse text-sm font-semibold text-muted">Đang tìm lời bài hát...</p>
            : <p className="m-0 text-sm font-semibold text-muted">{needsRemote ? "Chưa tìm thấy lời cho bài này." : "Bài hát này chưa có lời."}</p>;
    }

    const canShare = remote.result?.shareable && canAccessDashboard(user?.roles);
    const currentAt = synced ? lines[currentLyricIndex].at : 0;
    const playFrom = (time) => {
        player?.seek(Math.max(0, time));
        toggleIsPlayingSong(true);
    };

    return (
        <div className="flex flex-col gap-4">
            {synced && (
                // z-[5]: dưới ảnh bìa dính (z 10) của màn Đang phát trên điện thoại.
                <div ref={panelRef} className={cn("flex flex-col gap-2", adjust.open && "sticky top-0 z-[5] bg-card py-2 before:absolute before:inset-x-0 before:bottom-full before:h-5 before:bg-card before:content-['']")}>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" aria-expanded={adjust.open}
                                onClick={() => setAdjust({...adjust, open: !adjust.open})}>
                            {adjust.open ? "Xong" : "Lời bị lệch?"}
                        </Button>
                        {adjust.open && canShare && (
                            <Button size="sm" disabled={sharing || JSON.stringify(anchors) === JSON.stringify(shared)} onClick={share}>
                                Lưu cho mọi người
                            </Button>
                        )}
                        {adjust.open && <span role="status" className="text-sm font-semibold text-muted">Lệch: {formatOffset(shiftAt(anchors, currentAt))}</span>}
                    </div>
                    {adjust.open && (
                        <div role="group" aria-label="Chỉnh lệch lời" className="flex flex-wrap items-center gap-2">
                            <p className="m-0 w-full text-xs font-semibold text-muted">
                                {anchors.length === 0
                                    ? 'Nghe tới câu nào thì bấm "Đang hát" ở câu đó, cả bài tính lại theo. Bấm vào chữ để tua tới nghe thử.'
                                    : 'Đoạn sau còn lệch thì bấm "Đang hát" ở câu đang nghe: tính lại từ câu đó trở đi, phần trước giữ nguyên.'}
                            </p>
                            <Button variant="outline" size="sm" className="px-3" aria-label="Sớm hơn 0,5s" onClick={() => change(nudge(anchors, currentAt, -STEP))}>−0,5s</Button>
                            <Button variant="outline" size="sm" className="px-3" aria-label="Muộn hơn 0,5s" onClick={() => change(nudge(anchors, currentAt, STEP))}>+0,5s</Button>
                            <Button variant="outline" size="sm" className="px-3" disabled={!adjust.undo.length}
                                    onClick={() => setOwn(adjust.undo[adjust.undo.length - 1], adjust.undo.slice(0, -1))}>Hoàn tác</Button>
                            <Button variant="outline" size="sm" className="px-3" disabled={!anchors.length} onClick={() => change(NO_TIMING)}>Về lời gốc</Button>
                            {adjust.own && shared.length > 0 && (
                                <Button variant="outline" size="sm" className="px-3" onClick={() => change(null)}>Dùng bản chung</Button>
                            )}
                        </div>
                    )}
                </div>
            )}
            <div ref={lyricsRef} className="flex flex-col gap-2">
                {lines.map((lyric, index) => {
                    const current = index === currentLyricIndex;
                    const className = cn(
                        "m-0 transition-colors duration-300",
                        current
                            ? "text-[22px] font-extrabold tracking-[-.02em] text-acc-text"
                            : "text-[15px] font-semibold text-muted"
                    );
                    const props = {"aria-current": current ? "true" : undefined};
                    if (!synced) return <p key={index} {...props} className={className}>{lyric.content}</p>;
                    return (
                        <div key={index} className="flex items-center justify-between gap-3">
                            <button type="button" {...props} title="Phát từ câu này" onClick={() => playFrom(lyric.time)}
                                    style={{fontFamily: "inherit"}}
                                    className={cn(className, "min-w-0 cursor-pointer border-0 bg-transparent p-0 text-left", !current && "hover:text-ink")}>
                                {lyric.content}
                            </button>
                            {adjust.open && (
                                <Button variant={current ? "accent" : "soft"} size="sm" className="shrink-0"
                                        aria-label={`Đang hát câu này: ${lyric.content}`}
                                        onClick={() => change(alignLine(anchors, lyric.at, currentTime))}>
                                    Đang hát
                                </Button>
                            )}
                        </div>
                    );
                })}
            </div>
            {fromLrclib && (
                <p className="m-0 text-xs text-muted">
                    Lời từ <a href="https://lrclib.net" target="_blank" rel="noreferrer" className="font-semibold text-muted underline">LRCLIB</a>
                    {remote.result.synced ? "" : " (chưa có mốc thời gian)"}
                </p>
            )}
        </div>
    );
}
