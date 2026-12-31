import {fireEvent} from "@testing-library/react";
import {installDevtoolsGuard} from "../devtoolsGuard";

let uninstall;
beforeEach(() => {
    document.body.innerHTML = '<p>chữ</p><input/><textarea></textarea>';
    uninstall = installDevtoolsGuard();
});
afterEach(() => uninstall());

const blocked = (init) => !fireEvent.keyDown(document.querySelector("p"), init);
const ctrlShift = {ctrlKey: true, shiftKey: true};
const cmdOption = {metaKey: true, altKey: true};

test.each([
    [{code: "F12", key: "F12"}],
    [{code: "KeyI", ...ctrlShift}], [{code: "KeyJ", ...ctrlShift}], [{code: "KeyC", ...ctrlShift}], [{code: "KeyK", ...ctrlShift}],
    [{code: "KeyU", ctrlKey: true}],
    [{code: "KeyI", key: "ˆ", ...cmdOption}], [{code: "KeyU", ...cmdOption}],
])("chặn %j", (init) => expect(blocked(init)).toBe(true));

test.each([
    [{code: "KeyC", ctrlKey: true}], [{code: "KeyV", ctrlKey: true}], [{code: "KeyR", ...ctrlShift}],
    [{code: "KeyI"}], [{code: "KeyC", metaKey: true}], [{code: "KeyU"}], [{code: "KeyU", ctrlKey: true, altKey: true}],
])("không chặn %j", (init) => expect(blocked(init)).toBe(false));

test("chặn menu chuột phải, trừ ô nhập", () => {
    expect(fireEvent.contextMenu(document.querySelector("p"))).toBe(false);
    expect(fireEvent.contextMenu(document.querySelector("input"))).toBe(true);
    expect(fireEvent.contextMenu(document.querySelector("textarea"))).toBe(true);
});

test("gỡ thì trở lại bình thường", () => {
    uninstall();
    expect(blocked({code: "F12", key: "F12"})).toBe(false);
    expect(fireEvent.contextMenu(document.querySelector("p"))).toBe(true);
});
