import { albumCoverOf } from "../albumCover";

test("album có coverImageUrl → dùng ảnh đó", () => {
  expect(albumCoverOf({ coverImageUrl: "a.jpg", songs: [{ coverImageUrl: "s.jpg" }] })).toBe("a.jpg");
});
test("album không ảnh → ảnh bài đầu tiên", () => {
  expect(albumCoverOf({ coverImageUrl: "", songs: [{ coverImageUrl: "s.jpg" }, { coverImageUrl: "t.jpg" }] })).toBe("s.jpg");
});
test.each([[{}], [{ songs: [] }], [{ songs: null }], [undefined]])("album %j không có gì → undefined", (album) => {
  expect(albumCoverOf(album)).toBeUndefined();
});
