import axios from "axios";
import {cleanTitle, findLyrics, parseLrc, pickMatch, unaccent, __resetLyricsCache} from "../lrclib";

jest.mock("axios", () => ({__esModule: true, default: {get: jest.fn()}}));
jest.mock("../../../utils/axiosClient", () => ({__esModule: true, default: {put: jest.fn()}}));

const result = (over) => ({
    id: 1, trackName: "Bài Thử", artistName: "Ca Sĩ A", duration: 200,
    instrumental: false, plainLyrics: "dòng một\ndòng hai", syncedLyrics: "[00:01.00]dòng một\n[00:05.50]dòng hai",
    ...over,
});

describe("unaccent", () => {
    test("bỏ dấu tiếng Việt, đ → d", () => {
        expect(unaccent("Mối Duyên Vàng Đẹp")).toBe("Moi Duyen Vang Dep");
    });
});

describe("cleanTitle", () => {
    test("bỏ tiền tố 'NGHỆ SĨ - ', phần trong ngoặc và feat", () => {
        expect(cleanTitle("TUẤN CRY - MỐI DUYÊN VÀNG (feat. VÕ THU HÀ)", ["Tuấn Cry", "Võ Thu Hà"])).toBe("MỐI DUYÊN VÀNG");
    });
    test("bỏ đuôi '| Official MV' và [MV]", () => {
        expect(cleanTitle("Bài Thử | Official Music Video [MV]", [])).toBe("Bài Thử");
    });
    test("tên không có tiền tố nghệ sĩ thì giữ nguyên", () => {
        expect(cleanTitle("Một - Hai", ["Ca Sĩ A"])).toBe("Một - Hai");
    });
    test("bỏ 'ft.' ở cuối", () => {
        expect(cleanTitle("Bài Thử ft. Ca Sĩ B", [])).toBe("Bài Thử");
    });
});

describe("parseLrc", () => {
    test("đọc mốc [mm:ss.xx], bỏ dòng rỗng và thẻ không phải thời gian, sắp xếp theo thời gian", () => {
        expect(parseLrc("[ar:Ai đó]\n[00:05.50]dòng hai\n[00:01.00]dòng một\n[00:07.00]\n[01:02.3]dòng ba"))
            .toEqual([{time: 1, text: "dòng một"}, {time: 5.5, text: "dòng hai"}, {time: 62.3, text: "dòng ba"}]);
    });
    test("một dòng nhiều mốc thời gian", () => {
        expect(parseLrc("[00:01.00][00:10.00]điệp khúc")).toEqual([{time: 1, text: "điệp khúc"}, {time: 10, text: "điệp khúc"}]);
    });
});

describe("pickMatch", () => {
    const want = {title: "Bài Thử", artists: ["Ca Sĩ A"], duration: 202};
    test("chọn bài khớp tên (không phân biệt dấu/hoa thường), khớp nghệ sĩ, lệch thời lượng ≤ 8 giây", () => {
        const good = result({id: 2, trackName: "bai thu", artistName: "Ca Si A"});
        expect(pickMatch([result({id: 3, trackName: "Bài Khác"}), good], want)).toBe(good);
    });
    test("lệch thời lượng quá 8 giây thì bỏ", () => {
        expect(pickMatch([result({duration: 260})], want)).toBeNull();
    });
    test("nghệ sĩ không khớp thì bỏ", () => {
        expect(pickMatch([result({artistName: "Người Khác"})], want)).toBeNull();
    });
    test("ưu tiên bản có lời chạy theo giây", () => {
        const plain = result({id: 4, syncedLyrics: null});
        const synced = result({id: 5});
        expect(pickMatch([plain, synced], want)).toBe(synced);
    });
    test("nhiều bản có lời theo giây thì lấy bản có thời lượng gần nhất", () => {
        const far = result({id: 6, duration: 208});
        const near = result({id: 7, duration: 203});
        expect(pickMatch([far, near], want)).toBe(near);
    });
    test("bỏ bản nhạc không lời", () => {
        expect(pickMatch([result({instrumental: true, plainLyrics: null, syncedLyrics: null})], want)).toBeNull();
    });
    test("không biết thời lượng thì không xét thời lượng", () => {
        expect(pickMatch([result({duration: 999})], {...want, duration: 0})).not.toBeNull();
    });
});

describe("findLyrics", () => {
    const song = {songId: 7, title: "CA SĨ A - Bài Thử (Official MV)", artists: [{artistName: "Ca Sĩ A"}], duration: 200};

    beforeEach(() => {
        __resetLyricsCache();
        global.fetch = jest.fn();
        axios.get.mockReset().mockRejectedValue(new Error("BE lỗi"));
    });

    const reply = (data) => Promise.resolve({ok: true, json: () => Promise.resolve(data)});

    test("BE có lời: dùng luôn, không gọi LRCLIB, mở lại không hỏi nữa", async () => {
        axios.get.mockResolvedValue({status: 200, data: {syncedLyrics: "[00:01.00]từ BE", plainLyrics: null}});
        expect(await findLyrics(song)).toEqual({synced: true, lines: [{time: 1, text: "từ BE"}], timing: [], shareable: true});
        await findLyrics(song);
        expect(axios.get).toHaveBeenCalledTimes(1);
        expect(axios.get.mock.calls[0][0]).toMatch(/\/api\/public\/songs\/7\/lyrics$/);
        expect(fetch).not.toHaveBeenCalled();
    });

    test("BE chỉ có lời thường: không có mốc thời gian", async () => {
        axios.get.mockResolvedValue({status: 200, data: {syncedLyrics: null, plainLyrics: "a\nb"}});
        expect(await findLyrics(song)).toEqual({synced: false, lines: [{time: null, text: "a"}, {time: null, text: "b"}], timing: [], shareable: false});
    });

    test("BE báo bài không có lời (204): không gọi LRCLIB", async () => {
        axios.get.mockResolvedValue({status: 204, data: ""});
        expect(await findLyrics(song)).toBeNull();
        expect(fetch).not.toHaveBeenCalled();
    });

    test("BE lỗi: tìm bằng từ khoá không dấu; có lời theo giây thì trả {synced, lines}", async () => {
        fetch.mockReturnValueOnce(reply([result({})]));
        const r = await findLyrics(song);
        expect(fetch).toHaveBeenCalledTimes(1);
        const url = new URL(fetch.mock.calls[0][0]);
        expect(url.origin + url.pathname).toBe("https://lrclib.net/api/search");
        expect(url.searchParams.get("q")).toBe("Bai Thu Ca Si A");
        expect(r).toEqual({synced: true, lines: [{time: 1, text: "dòng một"}, {time: 5.5, text: "dòng hai"}]});
    });

    test("không có kết quả theo tên + nghệ sĩ thì thử lại chỉ với tên bài", async () => {
        fetch.mockReturnValueOnce(reply([])).mockReturnValueOnce(reply([result({syncedLyrics: null})]));
        const r = await findLyrics(song);
        expect(new URL(fetch.mock.calls[1][0]).searchParams.get("q")).toBe("Bai Thu");
        expect(r).toEqual({synced: false, lines: [{time: null, text: "dòng một"}, {time: null, text: "dòng hai"}]});
    });

    test("không tìm thấy thì null; lần sau cùng bài không gọi lại", async () => {
        fetch.mockReturnValue(reply([]));
        expect(await findLyrics(song)).toBeNull();
        const calls = fetch.mock.calls.length;
        expect(await findLyrics(song)).toBeNull();
        expect(fetch.mock.calls.length).toBe(calls);
    });

    test("lỗi mạng thì null và lần sau được thử lại", async () => {
        fetch.mockRejectedValueOnce(new Error("mạng lỗi"));
        expect(await findLyrics(song)).toBeNull();
        fetch.mockReturnValueOnce(reply([result({})]));
        expect(await findLyrics(song)).not.toBeNull();
    });
});
