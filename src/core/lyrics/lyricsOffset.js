/**
 * Độ lệch lời so với video/bản nhạc đang phát (giây), nhớ theo từng bài trong localStorage.
 * Dương: lời hiện muộn hơn mốc gốc (video có đoạn mở đầu); âm: sớm hơn.
 */
const KEY = "lyricsOffsets";

// Theo nguồn phát: cùng một bài đổi sang video khác thì độ lệch cũ không còn đúng.
const idOf = (song) => (song.externalId ? `${song.source}:${song.externalId}` : `song:${song.songId}`);

const readAll = () => {
    try {
        const all = JSON.parse(window.localStorage.getItem(KEY));
        return all && typeof all === "object" ? all : {};
    } catch {
        return {};
    }
};

export function getLyricsOffset(song) {
    if (!song) return 0;
    const value = readAll()[idOf(song)];
    return Number.isFinite(value) ? value : 0;
}

/** Lưu độ lệch (làm tròn 0,1 giây) và trả lại giá trị đã làm tròn; 0 thì xoá khỏi bộ nhớ. */
export function saveLyricsOffset(song, seconds) {
    const value = Math.round(seconds * 10) / 10 || 0;
    const all = readAll();
    if (value) all[idOf(song)] = value;
    else delete all[idOf(song)];
    try {
        window.localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
        /* localStorage bị chặn: chỉ có tác dụng tới khi đổi bài */
    }
    return value;
}
