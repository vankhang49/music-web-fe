import {useEffect, useRef, useState} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {Button, cn, useAudioTime} from "../../ui";
import {findLyrics} from "../../core/lyrics/lrclib";
import {getLyricsOffset, saveLyricsOffset} from "../../core/lyrics/lyricsOffset";
// Còn giữ lớp .audio-card dùng chung với SongCard / trang Nghệ sĩ.
import "./LyricsPlay.css";

const extractLyrics = (htmlLyrics) => {
    if (!htmlLyrics) return [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlLyrics, 'text/html');
    const lyrics = Array.from(doc.querySelectorAll('p')).map(p => p.textContent.trim());
    return lyrics.filter(line => line.length > 0); // Remove empty lines
};

const STEP = 0.5; // giây
// Độ lệch lưu tròn 0,1 giây nên có thể nhích quá vị trí vừa bấm tới 0,05 giây.
const ROUNDING = 0.06;

const formatOffset = (seconds) => `${seconds > 0 ? "+" : ""}${seconds.toFixed(1).replace(".", ",")} giây`;

/**
 * Lời bài hát hiện tại, tô dòng đang hát bằng màu nhấn.
 * Ưu tiên lời trong DB (song.lyrics, HTML); bài chưa có lời thì tìm trên LRCLIB.
 * Lời có mốc thời gian thì chạy theo giây; không có thì chỉ hiện lời, không tô dòng nào.
 * Mốc của LRCLIB theo bản audio phát hành nên có thể lệch với video: người nghe chỉnh được, nhớ theo bài.
 */
export function LyricsPlay() {
    const {playSongList, songIndexList} = usePlayMusic();
    const {current: currentTime, duration: audioDuration} = useAudioTime();
    const lyricsRef = useRef(null);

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

    // {key, value, open}: độ lệch và bảng chỉnh của bài đang phát; đổi bài thì đọc lại và đóng bảng.
    const [adjust, setAdjust] = useState({key: null, value: 0, open: false});
    if (adjust.key !== songKey) setAdjust({key: songKey, value: getLyricsOffset(song), open: false});
    const changeOffset = (seconds) => setAdjust({...adjust, value: saveLyricsOffset(song, seconds)});

    let lines;
    let fromLrclib = false;
    let synced = false;
    if (!needsRemote) {
        lines = dbLyrics.map((content) => ({content}));
    } else if (remote.key === songKey && remote.status === "done" && remote.result) {
        fromLrclib = true;
        synced = remote.result.synced;
        lines = remote.result.lines.map((l) => ({time: l.time, content: l.text}));
    } else {
        lines = [];
    }

    let currentLyricIndex = synced ? 0 : -1;
    if (synced) {
        for (let i = 0; i < lines.length; i++) {
            if (currentTime + ROUNDING >= lines[i].time + adjust.value) currentLyricIndex = i;
            else break;
        }
    }

    useEffect(() => {
        const el = lyricsRef.current?.children[currentLyricIndex];
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({behavior: "smooth", block: "nearest"});
        }
    }, [currentLyricIndex, lines.length]);

    if (lines.length === 0) {
        const searching = needsRemote && (remote.key !== songKey || remote.status === "loading");
        return searching
            ? <p role="status" className="m-0 animate-pulse text-sm font-semibold text-muted">Đang tìm lời bài hát...</p>
            : <p className="m-0 text-sm font-semibold text-muted">{needsRemote ? "Chưa tìm thấy lời cho bài này." : "Bài hát này chưa có lời."}</p>;
    }

    return (
        <div className="flex flex-col gap-4">
            {synced && (
                <div className={cn("flex flex-col items-start gap-2", adjust.open && "sticky top-0 z-10 bg-card py-2 before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-card before:content-['']")}>
                    <Button variant="outline" size="sm" aria-expanded={adjust.open}
                            onClick={() => setAdjust({...adjust, open: !adjust.open})}>
                        {adjust.open ? "Xong" : "Lời bị lệch?"}
                    </Button>
                    {adjust.open && (
                        <div role="group" aria-label="Chỉnh lệch lời" className="flex flex-wrap items-center gap-2">
                            <p className="m-0 w-full text-sm font-semibold text-muted">
                                Nghe tới câu nào thì bấm vào câu đó, cả bài sẽ dịch theo.
                            </p>
                            <Button variant="outline" size="sm" onClick={() => changeOffset(adjust.value - STEP)}>Sớm hơn 0,5s</Button>
                            <Button variant="outline" size="sm" onClick={() => changeOffset(adjust.value + STEP)}>Muộn hơn 0,5s</Button>
                            <Button variant="outline" size="sm" disabled={!adjust.value} onClick={() => changeOffset(0)}>Đặt lại</Button>
                            <span role="status" className="text-sm font-semibold text-muted">Lệch: {formatOffset(adjust.value)}</span>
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
                    return synced && adjust.open ? (
                        <button
                            key={index}
                            type="button"
                            {...props}
                            onClick={() => changeOffset(currentTime - lyric.time)}
                            style={{fontFamily: "inherit"}}
                            className={cn(className, "cursor-pointer border-0 bg-transparent p-0 text-left", !current && "hover:text-ink")}
                        >
                            {lyric.content}
                        </button>
                    ) : (
                        <p key={index} {...props} className={className}>{lyric.content}</p>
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
