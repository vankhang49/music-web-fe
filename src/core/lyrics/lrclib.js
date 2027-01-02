/**
 * Lời bài hát từ LRCLIB (https://lrclib.net), kho lời miễn phí do cộng đồng đóng góp.
 * Hỏi BE trước: BE lưu lời vào DB nên mở lại không phụ thuộc LRCLIB. BE không trả lời được thì gọi thẳng
 * LRCLIB từ trình duyệt (API cho phép CORS). Lưu ý: lời trên LRCLIB không được
 * cấp phép bản quyền; dùng theo quyết định của chủ dự án.
 *
 * LRCLIB không tìm được khi từ khoá có dấu tiếng Việt nên luôn tìm bằng chữ không dấu.
 */

import axios from "axios";
import axiosClient from "../../utils/axiosClient";
import {videoOf} from "./lyricsTiming";

const SERVER_TIMEOUT = 15000; // BE có thể phải hỏi LRCLIB hai lượt
const SEARCH_URL = "https://lrclib.net/api/search";
const MAX_DURATION_DIFF = 8; // giây

export const unaccent = (s) =>
    String(s ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");

const norm = (s) => unaccent(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Tên bài sạch để tìm: bỏ "NGHỆ SĨ - ", phần trong ngoặc, "| ...", "feat./ft. ...". */
export function cleanTitle(title, artistNames = []) {
    let t = String(title ?? "");
    const dash = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (dash) {
        const left = norm(dash[1]);
        const isArtist = artistNames.some((a) => {
            const n = norm(a);
            return n && (left.includes(n) || n.includes(left));
        });
        if (isArtist) t = dash[2];
    }
    t = t.split("|")[0];
    t = t.replace(/[([【][^)\]】]*[)\]】]/g, " ");
    t = t.replace(/\s(?:feat\.?|ft\.?)\s.*$/i, " ");
    return t.replace(/\s+/g, " ").trim();
}

/** Đọc lời dạng LRC thành [{time (giây), text}] theo thứ tự thời gian; bỏ dòng rỗng và thẻ thông tin. */
export function parseLrc(text) {
    const lines = [];
    String(text ?? "").split(/\r?\n/).forEach((raw) => {
        const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:\.\d{1,3})?)\]/g)];
        if (!stamps.length) return;
        const content = raw.replace(/\[[^\]]*\]/g, "").trim();
        if (!content) return;
        stamps.forEach((m) => lines.push({time: Math.round((Number(m[1]) * 60 + Number(m[2])) * 1000) / 1000, text: content}));
    });
    return lines.sort((a, b) => a.time - b.time);
}

const plainLines = (text) =>
    String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => ({time: null, text: l}));

/** Chọn kết quả khớp tên bài, nghệ sĩ và thời lượng (lệch ≤ 8 giây); ưu tiên bản có lời theo giây, rồi tới bản có thời lượng gần nhất. */
export function pickMatch(results, {title, artists = [], duration}) {
    const wantTitle = norm(title);
    const wantArtists = artists.map(norm).filter(Boolean);
    const ok = (Array.isArray(results) ? results : []).filter((r) => {
        if (r.instrumental || (!r.syncedLyrics && !r.plainLyrics)) return false;
        const got = norm(cleanTitle(r.trackName, [r.artistName]));
        if (!got || !wantTitle || !(got === wantTitle || got.includes(wantTitle) || wantTitle.includes(got))) return false;
        if (wantArtists.length) {
            const artist = norm(r.artistName);
            if (!wantArtists.some((a) => artist.includes(a) || a.includes(artist))) return false;
        }
        if (duration > 0 && Number(r.duration) > 0 && Math.abs(Number(r.duration) - duration) > MAX_DURATION_DIFF) return false;
        return true;
    });
    const diff = (r) => (duration > 0 && Number(r.duration) > 0 ? Math.abs(Number(r.duration) - duration) : MAX_DURATION_DIFF);
    // sort giữ nguyên thứ tự của LRCLIB khi bằng nhau.
    return ok.sort((a, b) => Boolean(b.syncedLyrics) - Boolean(a.syncedLyrics) || diff(a) - diff(b))[0] || null;
}

const cache = new Map();
export const __resetLyricsCache = () => cache.clear();

async function search(q) {
    const url = new URL(SEARCH_URL);
    url.searchParams.set("q", q);
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
    return res.json();
}

const toResult = ({syncedLyrics, plainLyrics}) => {
    const synced = parseLrc(syncedLyrics);
    if (synced.length) return {synced: true, lines: synced};
    const plain = plainLines(plainLyrics);
    return plain.length ? {synced: false, lines: plain} : null;
};

/** Lời từ BE; null = bài không có lời (204). Ném lỗi khi BE không trả lời được. */
async function fromServer(songId) {
    const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/public/songs/${songId}/lyrics`, {timeout: SERVER_TIMEOUT});
    if (res.status === 204) return null;
    const result = toResult(res.data || {});
    if (!result) throw new Error("BE trả lời không có nội dung");
    return {...result, timing: res.data.timing || [], shareable: result.synced};
}

/** Lưu mốc canh dùng chung (quản trị viên, trợ lý); mở lại bài trong phiên này cũng thấy mốc mới. Lỗi thì ném ra. */
export async function shareTiming(song, anchors) {
    await axiosClient.put(`songs/${song.songId}/lyrics/timing`, {video: videoOf(song), anchors});
    const key = song.songId ?? song.title;
    const job = cache.get(key);
    if (job) cache.set(key, job.then((result) => result && {...result, timing: anchors}));
}

/**
 * Tìm lời cho một bài: {synced: true, lines:[{time,text}]} | {synced: false, lines:[{time:null,text}]} | null.
 * Lời từ BE có thêm timing (mốc canh dùng chung) và shareable (lưu được mốc mới).
 * Kết quả (kể cả "không có") được nhớ theo bài; lỗi mạng thì không nhớ để lần sau thử lại.
 */
export function findLyrics(song, durationFallback = 0) {
    if (!song?.title) return Promise.resolve(null);
    const key = song.songId ?? song.title;
    if (cache.has(key)) return cache.get(key);

    const artists = (song.artists || []).map((a) => a?.artistName).filter(Boolean);
    const title = cleanTitle(song.title, artists);
    const want = {title, artists, duration: Number(song.duration) || durationFallback || 0};

    const job = (async () => {
        if (song.songId != null) {
            try {
                return await fromServer(song.songId);
            } catch {
                /* BE lỗi, đang ngủ hoặc không hỏi được LRCLIB: tự tìm bên dưới */
            }
        }
        const queries = artists.length ? [`${title} ${artists[0]}`, title] : [title];
        for (const q of queries) {
            const match = pickMatch(await search(unaccent(q)), want);
            if (match) return toResult(match);
        }
        return null;
    })().catch(() => {
        cache.delete(key);
        return null;
    });
    cache.set(key, job);
    return job;
}
