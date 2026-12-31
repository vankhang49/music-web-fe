import {resolveAppearance} from "../resolve";
import * as guestEventState from "../guestEventState";

const EVENT = {eventId: 3, backgroundUrl: "https://x/event.jpg", frameUrl: "https://x/frame.png", disabled: false};
const MINE = "https://x/mine.jpg";

test("có sự kiện và chưa tắt → nền và khung theo sự kiện", () => {
    expect(resolveAppearance({personalBackground: MINE, event: EVENT, eventsEnabled: true}))
        .toEqual({backgroundUrl: EVENT.backgroundUrl, frameUrl: EVENT.frameUrl, eventActive: true});
});

test.each([
    ["tắt mọi sự kiện", {event: EVENT, eventsEnabled: false}],
    ["tắt riêng gói", {event: {...EVENT, disabled: true}, eventsEnabled: true}],
    ["không có sự kiện", {event: null, eventsEnabled: true}],
])("%s → nền cá nhân, không có khung", (_, input) => {
    expect(resolveAppearance({personalBackground: MINE, ...input}))
        .toEqual({backgroundUrl: MINE, frameUrl: null, eventActive: false});
});

test("không có sự kiện, không có nền cá nhân → null", () => {
    expect(resolveAppearance({personalBackground: null, event: null, eventsEnabled: true}))
        .toEqual({backgroundUrl: null, frameUrl: null, eventActive: false});
});

test("guestEventState: mặc định, ghi từng phần, theo eventId, dữ liệu hỏng", () => {
    localStorage.clear();
    const empty = {disabled: false, popupDate: null, songDate: null};
    expect(guestEventState.get(3)).toEqual(empty);
    guestEventState.set(3, {popupDate: "2026-12-28"});
    guestEventState.set(3, {disabled: true});
    expect(JSON.parse(localStorage.getItem("eventState:3")))
        .toEqual({disabled: true, popupDate: "2026-12-28", songDate: null});
    expect(guestEventState.get(4)).toEqual(empty);
    localStorage.setItem("eventState:4", "{hỏng");
    expect(guestEventState.get(4)).toEqual(empty);
});
