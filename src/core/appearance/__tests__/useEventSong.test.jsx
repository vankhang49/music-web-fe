// Ghép thật AppearanceProvider (khách, trạng thái ở localStorage) + PlayMusicProvider + EventPopup.
import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import {toast} from "react-toastify";
import * as service from "../../services/AppearanceService";
import {__resetAuthForTests, setGuest} from "../../auth/authStore";
import {ThemeProvider} from "../../../ui/theme/ThemeProvider";
import {AppearanceProvider, useAppearance} from "../../contexts/AppearanceContext";
import {PlayMusicProvider, usePlayMusic} from "../../contexts/PlayMusicContext";
import {EventPopup} from "../../../components/Event/EventPopup";
import * as guestEventState from "../guestEventState";
import {useEventSong} from "../useEventSong";

jest.mock("react-toastify", () => ({toast: Object.assign(jest.fn(), {error: jest.fn(), info: jest.fn()})}));
jest.mock("../../services/AuthenticationService", () => ({getProfile: jest.fn()}));
jest.mock("../../services/AppearanceService", () => ({getActiveEvent: jest.fn()}));

const SONG = {songId: 50, title: "Bài sự kiện", songUrl: "/event.mp3"};
const A = {songId: 1, title: "A", songUrl: "/a.mp3"};
const B = {songId: 2, title: "B", songUrl: "/b.mp3"};
const event = (patch) => ({
    eventId: 3, name: "Tết", message: "Chúc mừng", backgroundUrl: null, frameUrl: null, song: SONG,
    disabled: null, popupDue: null, songDue: null, ...patch,
});
const today = () => {
    const d = new Date();
    const two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

let play;
let appearance;
function Harness() {
    play = usePlayMusic();
    appearance = useAppearance();
    useEventSong();
    return (
        <>
            <EventPopup/>
            <p>Vùng trống</p>
            <button type="button" onClick={() => {
                play.addSongList([A, B]);
                play.changeSongIndex(0);
            }}>Nghe album</button>
        </>
    );
}

const flush = () => act(async () => { jest.runOnlyPendingTimers(); });
const ids = () => play.playSongList.map((s) => s.songId);
const blank = () => screen.getByText("Vùng trống");
const clickBlank = async () => {
    fireEvent.click(blank());
    await flush();
};

/** popupSeen: hôm nay đã xem popup rồi (chỉ còn bài chờ chèn). */
async function mount({popupSeen = true, songSeen = false, data = event()} = {}) {
    if (popupSeen) guestEventState.set(3, {popupDate: today()});
    if (songSeen) guestEventState.set(3, {songDate: today()});
    service.getActiveEvent.mockResolvedValue(data);
    render(
        <ThemeProvider>
            <AppearanceProvider><PlayMusicProvider><Harness/></PlayMusicProvider></AppearanceProvider>
        </ThemeProvider>
    );
    await act(async () => { setGuest(); });
    expect(appearance.status).toBe("ready");
}

beforeEach(() => {
    jest.useFakeTimers();
    __resetAuthForTests();
    localStorage.clear();
    toast.mockClear();
});
afterEach(() => jest.useRealTimers());

test("popup đang mở: click và phím không chèn bài", async () => {
    await mount({popupSeen: false});
    fireEvent.click(screen.getByText("Chúc mừng"));
    fireEvent.keyDown(document.body, {key: "a"});
    await clickBlank();
    expect(play.playSongList).toEqual([]);
    expect(guestEventState.get(3).songDate).toBeNull();
});

test("bấm Tắt giao diện sự kiện → không bao giờ chèn", async () => {
    await mount({popupSeen: false});
    fireEvent.click(screen.getByRole("button", {name: "Tắt giao diện sự kiện"}));
    await flush();
    await clickBlank();
    await clickBlank();
    expect(play.playSongList).toEqual([]);
});

test("bấm Tuyệt là tương tác đầu tiên: danh sách trống thì phát luôn bài sự kiện", async () => {
    await mount({popupSeen: false});
    fireEvent.click(screen.getByRole("button", {name: "Tuyệt"}));
    await flush();
    expect(ids()).toEqual([50]);
    expect(play.songIndexList).toBe(0);
    expect(play.isPlayingSong).toBe(true);
    expect(guestEventState.get(3).songDate).toBe(today());
});

test("Esc đóng popup nhưng chưa phát (Esc không mở khoá autoplay); click sau đó mới chèn", async () => {
    await mount({popupSeen: false});
    fireEvent.keyDown(document.activeElement, {key: "Escape"});
    await flush();
    expect(play.playSongList).toEqual([]);
    await clickBlank();
    expect(ids()).toEqual([50]);
});

test("click đầu tiên là nghe album: album phát trước, bài sự kiện ngay sau", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", {name: "Nghe album"}));
    await flush();
    expect(ids()).toEqual([1, 50, 2]);
    expect(play.songIndexList).toBe(0);
});

test("chuột thật: giữa pointerdown và click có độ trễ, album vẫn không ghi đè bài sự kiện", async () => {
    await mount();
    const button = screen.getByRole("button", {name: "Nghe album"});
    fireEvent.pointerDown(button);
    await act(async () => { jest.advanceTimersByTime(120); });
    fireEvent.click(button);
    await flush();
    expect(ids()).toEqual([1, 50, 2]);
});

test("đang có danh sách, click không chọn bài: chèn sau bài hiện tại, một lần, có toast", async () => {
    await mount({songSeen: false, popupSeen: false});
    act(() => {
        play.addSongList([A, B]);
        play.changeSongIndex(1);
    });
    const spy = jest.spyOn(guestEventState, "set");
    fireEvent.click(screen.getByRole("button", {name: "Tuyệt"}));
    await flush();
    expect(ids()).toEqual([1, 2, 50]);
    expect(play.songIndexList).toBe(1);
    await clickBlank();
    await clickBlank();
    expect(ids()).toEqual([1, 2, 50]);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("Đã thêm bài của sự kiện vào danh sách phát");
    expect(spy.mock.calls.filter(([, patch]) => patch.songDate)).toHaveLength(1);
    spy.mockRestore();
});

test("Enter trên nút cũng tính là tương tác, chỉ chèn một lần", async () => {
    await mount();
    fireEvent.keyDown(blank(), {key: "Enter"});
    fireEvent.click(blank());
    await flush();
    expect(ids()).toEqual([50]);
    expect(toast).toHaveBeenCalledTimes(1);
});

test.each(["Tab", "Shift", "Escape", "Control"])("phím %s không tính là tương tác", async (key) => {
    await mount();
    fireEvent.keyDown(blank(), {key});
    await flush();
    expect(play.playSongList).toEqual([]);
});

test("bài sự kiện đã nằm ngay sau: không chèn thêm, không toast, vẫn ghi đã chèn", async () => {
    await mount();
    act(() => play.addSongList([A, SONG]));
    await clickBlank();
    expect(ids()).toEqual([1, 50]);
    expect(toast).not.toHaveBeenCalled();
    expect(guestEventState.get(3).songDate).toBe(today());
});

test("DTO nhẹ thiếu artists: được bổ sung mảng rỗng", async () => {
    await mount();
    await clickBlank();
    expect(play.playSongList[0]).toEqual({...SONG, artists: []});
});

test.each([
    ["songDue=false", {songSeen: true}],
    ["event.song null", {data: event({song: null})}],
    ["không có gói (eventActive=false)", {data: null}],
])("không chèn khi %s", async (_, options) => {
    await mount(options);
    await clickBlank();
    expect(play.playSongList).toEqual([]);
    expect(toast).not.toHaveBeenCalled();
});

describe("phím gõ chữ và tổ hợp phím", () => {
    test.each([
        ["input", <input aria-label="o"/>],
        ["textarea", <textarea aria-label="o"/>],
        ["select", <select aria-label="o"/>],
        ["contenteditable", <div aria-label="o" contentEditable suppressContentEditableWarning/>],
    ])("gõ trong %s thì không chèn", async (_, field) => {
        await mount();
        const {container} = render(field);
        fireEvent.keyDown(container.firstChild, {key: "a"});
        fireEvent.keyDown(container.firstChild, {key: "Enter"});
        await flush();
        expect(play.playSongList).toEqual([]);
    });

    test.each(["ctrlKey", "metaKey", "altKey"])("tổ hợp với %s không chèn", async (modifier) => {
        await mount();
        fireEvent.keyDown(blank(), {key: "c", [modifier]: true});
        await flush();
        expect(play.playSongList).toEqual([]);
    });
});

describe("danh sách bị thay ngay sau khi chèn", () => {
    const C = {songId: 7, title: "C", songUrl: "/c.mp3"};
    const D = {songId: 8, title: "D", songUrl: "/d.mp3"};
    const replace = (songs) => act(async () => {
        play.addSongList(songs);
        play.changeSongIndex(0);
    });
    async function inserted() {
        await mount();
        act(() => {
            play.addSongList([A, B]);
            play.changeSongIndex(0);
        });
        await clickBlank();
        expect(ids()).toEqual([1, 50, 2]);
    }

    test("bài chưa phát thì được chèn lại sau bài mới, đúng một lần, không toast/markSeen thêm", async () => {
        await inserted();
        const spy = jest.spyOn(guestEventState, "set");
        await replace([C]);
        expect(ids()).toEqual([7, 50]);
        expect(play.songIndexList).toBe(0);
        await replace([D]);
        expect(ids()).toEqual([8]);
        expect(toast).toHaveBeenCalledTimes(1);
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
    });

    test("bài sự kiện đã phát rồi thì không chèn lại", async () => {
        await inserted();
        act(() => play.changeSongIndex(1));
        await replace([C]);
        expect(ids()).toEqual([7]);
    });

    test("quá 30 giây thì không chèn lại", async () => {
        await inserted();
        await act(async () => { jest.advanceTimersByTime(30_000); });
        await replace([C]);
        expect(ids()).toEqual([7]);
    });

    test("đã tắt giao diện sự kiện thì không chèn lại", async () => {
        await inserted();
        await act(async () => { await appearance.setEventDisabled(true); });
        await replace([C]);
        expect(ids()).toEqual([7]);
    });

    test("danh sách bị thay bằng rỗng: không tự chèn và phát; có danh sách mới thì mới chèn lại", async () => {
        await inserted();
        act(() => play.toggleIsPlayingSong(false));
        await act(async () => { play.addSongList([]); });
        expect(play.playSongList).toEqual([]);
        expect(play.isPlayingSong).toBe(false);
        await replace([C]);
        expect(ids()).toEqual([7, 50]);
    });

    test.each([
        ["đang là bài hiện tại", [SONG, A]],
        ["đã nằm ngay sau", [A, SONG]],
    ])("bài sự kiện %s (không chèn thêm): thay danh sách thì không chèn lại", async (_, list) => {
        await mount();
        act(() => play.addSongList(list));
        await clickBlank();
        await replace([C]);
        expect(ids()).toEqual([7]);
    });
});
