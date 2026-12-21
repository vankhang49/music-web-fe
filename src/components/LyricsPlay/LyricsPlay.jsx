import {useEffect, useRef} from "react";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {cn, useAudioTime} from "../../ui";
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

/** Lời bài hát hiện tại (song.lyrics dạng HTML), tô dòng đang hát bằng màu nhấn. */
export function LyricsPlay() {
    const {playSongList, songIndexList} = usePlayMusic();
    const {current: currentTime} = useAudioTime();
    const lyricsRef = useRef(null);

    const song = playSongList[songIndexList];
    const lyrics = extractLyrics(song?.lyrics);
    const songDuration = song?.duration; // Thời lượng bài (giây)
    const lyricsWithTime = syncLyricsWithTime(lyrics, songDuration);

    const findCurrentLyric = () => {
        for (let i = 0; i < lyricsWithTime.length; i++) {
            if (currentTime >= lyricsWithTime[i].time &&
                (i === lyricsWithTime.length - 1 || currentTime < lyricsWithTime[i + 1].time)) {
                return i;
            }
        }
        return 0;
    };

    const currentLyricIndex = findCurrentLyric();

    useEffect(() => {
        const el = lyricsRef.current?.children[currentLyricIndex];
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({behavior: "smooth", block: "nearest"});
        }
    }, [currentLyricIndex]);

    if (lyricsWithTime.length === 0) {
        return <p className="m-0 text-sm font-semibold text-muted">Bài hát này chưa có lời.</p>;
    }

    return (
        <div ref={lyricsRef} className="flex flex-col gap-2">
            {lyricsWithTime.map((lyric, index) => {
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
    );
}
