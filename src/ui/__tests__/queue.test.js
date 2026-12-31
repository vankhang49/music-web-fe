import { nextIndex, prevIndex, randomIndex } from "../music/queue";

test("randomIndex: 1 bài → trả về chỉ số hiện tại, không treo", () => {
  expect(randomIndex(1, 0, () => 0.99)).toBe(0);
  expect(nextIndex({ length: 1, current: 0, random: true })).toBe(0);
});
test("0 bài → không đổi chỉ số (không NaN)", () => {
  expect(nextIndex({ length: 0, current: 0, random: true })).toBe(0);
  expect(nextIndex({ length: 0, current: 0, random: false })).toBe(0);
  expect(prevIndex(0, 0)).toBe(0);
});
test("3 bài + random → không bao giờ trùng chỉ số hiện tại, phủ đủ các bài còn lại", () => {
  for (let current = 0; current < 3; current++) {
    const seen = new Set();
    for (const r of [0, 0.2, 0.49, 0.5, 0.7, 0.999]) {
      const i = randomIndex(3, current, () => r);
      expect(i).not.toBe(current);
      expect(i >= 0 && i < 3).toBe(true);
      seen.add(i);
    }
    expect(seen.size).toBe(2);
  }
  for (let k = 0; k < 200; k++) expect(nextIndex({ length: 3, current: 1, random: true })).not.toBe(1);
});
test("tuần tự: next vòng về 0, prev vòng về cuối", () => {
  expect(nextIndex({ length: 3, current: 2, random: false })).toBe(0);
  expect(nextIndex({ length: 3, current: 0, random: false })).toBe(1);
  expect(prevIndex(3, 0)).toBe(2);
});
