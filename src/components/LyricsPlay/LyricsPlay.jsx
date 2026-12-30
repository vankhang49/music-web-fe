import {useEffect, useRef, useState} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {cn, useAudioTime} from "../../ui";
import {findLyrics} from "../../core/lyrics/lrclib";
// Còn giữ lớp .audio-card dùng chung với SongCard / trang Nghệ sĩ.
import "./LyricsPlay.css";

const extractLyrics = (htmlLyrics) => {
    if (!htmlLyrics) return [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlLyrics, 'text/html');
    const lyrics = Array.from(doc.querySelectorAll('p')).map(p => p.textContent.trim());
    return lyrics.filter(line => line.length > 0); // Remove empty lines
};

const syncLyricsWithTime = (lyrics, songDuration) => {
    // Chưa có dữ liệu thời gian từng dòng: chia đều thời lượng bài cho các dòng.
    const timePerLine = songDuration / lyrics.length;
    return lyrics.map((line, index) => ({
        time: index * timePerLine,
        content: line
    }));
};

/**
 * Lời bài hát hiện tại, tô dòng đang hát bằng màu nhấn.
 * Ưu tiên lời trong DB (song.lyrics, HTML); bài chưa có lời thì tìm trên LRCLIB.
 * Lời có mốc thời gian thì chạy theo giây; không có thì chia đều theo thời lượng bài.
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

    let lines;
    let fromLrclib = false;
    if (!needsRemote) {
        lines = syncLyricsWithTime(dbLyrics, songDuration);
    } else if (remote.key === songKey && remote.status === "done" && remote.result) {
        fromLrclib = true;
        lines = remote.result.synced
            ? remote.result.lines.map((l) => ({time: l.time, content: l.text}))
            : syncLyricsWithTime(remote.result.lines.map((l) => l.text), songDuration);
    } else {
        lines = [];
    }

    let currentLyricIndex = 0;
    for (let i = 0; i < lines.length; i++) {
        if (currentTime >= lines[i].time) currentLyricIndex = i;
        else break;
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
            <div ref={lyricsRef} className="flex flex-col gap-2">
                {lines.map((lyric, index) => {
                    const current = index === currentLyricIndex;
                    return (
                        <p
                            key={index}
                            aria-current={current ? "true" : undefined}
                            className={cn(
                                "m-0 transition-colors duration-300",
                                current
                                    ? "text-[22px] font-extrabold tracking-[-.02em] text-acc-text"
                                    : "text-[15px] font-semibold text-muted"
                            )}
                        >
                            {lyric.content}
                        </p>
                    );
                })}
            </div>
            {fromLrclib && (
                <p className="m-0 text-xs text-muted">
                    Lời từ <a href="https://lrclib.net" target="_blank" rel="noreferrer" className="font-semibold text-muted underline">LRCLIB</a>
                    {remote.result.synced ? "" : " (chưa có mốc thời gian, chạy theo ước lượng)"}
                </p>
            )}
        </div>
    );
}
