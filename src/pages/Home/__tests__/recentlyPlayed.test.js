import {pushRecent, RECENT_LIMIT} from "../recentlyPlayed";

const s = (id) => ({songId: id, title: `Bài ${id}`});

test("bài mới nhất đứng đầu", () => {
    expect(pushRecent([s(1)], s(2)).map((x) => x.songId)).toEqual([2, 1]);
});
test("bài phát lại được đưa lên đầu, không trùng", () => {
    expect(pushRecent([s(2), s(1)], s(1)).map((x) => x.songId)).toEqual([1, 2]);
});
test("tối đa 8 bài, bỏ bài cũ nhất", () => {
    let list = [];
    for (let i = 1; i <= 10; i++) list = pushRecent(list, s(i));
    expect(list).toHaveLength(RECENT_LIMIT);
    expect(list[0].songId).toBe(10);
    expect(list[7].songId).toBe(3);
});
test("không có bài thì giữ nguyên", () => {
    const list = [s(1)];
    expect(pushRecent(list, null)).toBe(list);
});
