import { initialsOf } from "../initials";

test.each([
  ["Nguyễn Văn An", "NA"],
  ["admin", "A"],
  ["  trần   thị   bích  ", "TB"],
  ["đỗ ân", "ĐÂ"],
  ["", "?"],
  ["   ", "?"],
  [null, "?"],
  [undefined, "?"],
])("initialsOf(%j) → %s", (name, expected) => {
  expect(initialsOf(name)).toBe(expected);
});

test("tên gõ dạng tổ hợp dấu (NFD) vẫn giữ dấu chữ đầu", () => {
  expect(initialsOf("Ân Đức".normalize("NFD"))).toBe("ÂĐ");
});
