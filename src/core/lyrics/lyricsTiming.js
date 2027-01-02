/**
 * Canh lời theo video. Mốc {at, shift} (giây): từ câu có thời gian gốc `at` trở đi, lời dịch đi `shift`
 * (dương: muộn hơn). Mốc đầu tiên áp cho cả các câu đứng trước nó, nên chỉ một mốc là cả bài dịch theo.
 *
 * Mốc dùng chung nằm ở máy chủ. Mốc người nghe tự canh nằm trong localStorage kèm bản dùng chung lúc đó (base):
 * bản dùng chung đổi thì bỏ bản tự canh.
 */
const KEY = "lyricsTiming";
const OLD_KEY = "lyricsOffsets"; // {id: số giây}, từ khi chỉ dịch được cả bài

const round = (seconds) => Math.round(seconds * 10) / 10 || 0;

/** Theo nguồn phát: cùng một bài đổi sang video khác thì mốc cũ không còn đúng. Giống videoOf của BE. */
export const videoOf = (song) => (song.externalId ? `${song.source}:${song.externalId}` : `song:${song.songId}`);

const anchorAt = (anchors, at) => anchors.filter((a) => a.at <= at).pop() || anchors[0] || null;

/** Độ lệch đang áp cho câu có thời gian gốc `at`. */
export const shiftAt = (anchors, at) => anchorAt(anchors, at)?.shift || 0;

/** Câu có thời gian gốc `at` đang hát ở giây `now`: tính lại từ câu đó trở đi (mốc đầu tiên: cả bài). */
export function alignLine(anchors, at, now) {
    const shift = round(now - at);
    return [
        ...anchors.filter((a) => a.at < at),
        {at, shift},
        // Mốc phía sau mà lại hát trước câu này thì chắc chắn sai.
        ...anchors.filter((a) => a.at > at && a.at + a.shift > at + shift),
    ];
}

/** Nhích đoạn chứa câu có thời gian gốc `at` thêm `delta` giây. */
export function nudge(anchors, at, delta) {
    const target = anchorAt(anchors, at);
    if (!target) return [{at, shift: round(delta)}];
    return anchors.map((a) => (a === target ? {...a, shift: round(a.shift + delta)} : a));
}

/** Áp mốc vào các câu; câu bị câu sau vượt lên trước thì kéo về bằng câu sau để thứ tự luôn đúng. */
export function applyTiming(lines, anchors) {
    if (!anchors.length) return lines;
    const result = lines.map((l) => ({...l, time: l.time + shiftAt(anchors, l.time)}));
    for (let i = result.length - 2; i >= 0; i--) result[i].time = Math.min(result[i].time, result[i + 1].time);
    return result;
}

const readAll = (key) => {
    try {
        const all = JSON.parse(window.localStorage.getItem(key));
        return all && typeof all === "object" ? all : {};
    } catch {
        return {};
    }
};

const write = (key, all) => {
    try {
        window.localStorage.setItem(key, JSON.stringify(all));
    } catch {
        /* localStorage bị chặn: chỉ có tác dụng tới khi đổi bài */
    }
};

const isAnchors = (v) => Array.isArray(v) && v.every((a) => Number.isFinite(a?.at) && Number.isFinite(a?.shift));

/** Mốc tự canh trên máy này, hoặc null. */
export function getOwnTiming(song, shared) {
    const own = readAll(KEY)[videoOf(song)];
    if (own) return own.base === JSON.stringify(shared) && isAnchors(own.anchors) ? own.anchors : null;
    const offset = readAll(OLD_KEY)[videoOf(song)];
    return Number.isFinite(offset) && !shared.length ? [{at: 0, shift: offset}] : null;
}

/** anchors null: bỏ bản tự canh, về bản dùng chung. */
export function saveOwnTiming(song, shared, anchors) {
    const all = readAll(KEY);
    if (anchors) all[videoOf(song)] = {base: JSON.stringify(shared), anchors};
    else delete all[videoOf(song)];
    write(KEY, all);
    const old = readAll(OLD_KEY);
    if (videoOf(song) in old) {
        delete old[videoOf(song)];
        write(OLD_KEY, old);
    }
}
