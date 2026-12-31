import {totalListens} from "../listens";

describe("totalListens", () => {
    it("cộng total của mảng songListens", () => {
        expect(totalListens({songListens: [{total: 1200}, {total: 300}]})).toBe(1500);
    });
    it("bỏ qua phần tử hỏng", () => {
        expect(totalListens({songListens: [{total: "5"}, {}, null, {total: "abc"}]})).toBe(5);
    });
    it("nhận số, null, undefined, mảng rỗng", () => {
        expect(totalListens({songListens: 42})).toBe(42);
        expect(totalListens({songListens: null})).toBe(0);
        expect(totalListens({})).toBe(0);
        expect(totalListens(undefined)).toBe(0);
        expect(totalListens({songListens: []})).toBe(0);
    });
});
