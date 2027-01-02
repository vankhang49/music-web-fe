import React from "react";
import "@testing-library/jest-dom";
import {act, fireEvent, render, screen} from "@testing-library/react";
import {toast} from "react-toastify";
import {LyricsPlay} from "../LyricsPlay";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {useAuth} from "../../../core/contexts/AuthContext";
import {findLyrics, shareTiming} from "../../../core/lyrics/lrclib";

let mockAudioTime = {current: 0, duration: 200};
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/lyrics/lrclib", () => ({findLyrics: jest.fn(), shareTiming: jest.fn()}));
jest.mock("../../../core/contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), error: jest.fn()}}));
jest.mock("../../../ui", () => ({
    cn: (...a) => a.filter(Boolean).join(" "),
    useAudioTime: () => mockAudioTime,
    Button: ({variant, size, ...rest}) => <button type="button" {...rest}/>,
}));

const song = {songId: 1, title: "Bài Thử", source: "YOUTUBE", externalId: "AAAAAAAAAAA", lyrics: null, artists: []};
const player = {seek: jest.fn()};
const toggleIsPlayingSong = jest.fn();
const withSong = (s) => usePlayMusic.mockReturnValue({playSongList: [s], songIndexList: 0, player, toggleIsPlayingSong});
const withRoles = (...roles) => useAuth.mockReturnValue({status: "authenticated", user: {userId: 1, roles}});

beforeEach(() => {
    mockAudioTime = {current: 0, duration: 200};
    findLyrics.mockReset();
    withRoles("ROLE_LISTENER");
    localStorage.clear();
});

test("bài có lời trong DB thì dùng lời đó, không gọi LRCLIB", () => {
    withSong({...song, lyrics: "<p>dòng của DB</p>"});
    render(<LyricsPlay/>);
    expect(screen.getByText("dòng của DB")).toBeTruthy();
    expect(findLyrics).not.toHaveBeenCalled();
});

test("chưa có lời: tìm LRCLIB, lời theo giây tô đúng dòng đang hát, ghi nguồn", async () => {
    mockAudioTime = {current: 6, duration: 200};
    findLyrics.mockResolvedValue({synced: true, lines: [{time: 1, text: "dòng một"}, {time: 5.5, text: "dòng hai"}, {time: 9, text: "dòng ba"}]});
    withSong(song);
    render(<LyricsPlay/>);
    expect(screen.getByRole("status").textContent).toMatch("Đang tìm lời bài hát");
    expect(await screen.findByText("dòng hai")).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("dòng một")).not.toHaveAttribute("aria-current");
    expect(findLyrics).toHaveBeenCalledWith(song, 200);
    expect(screen.getByRole("link", {name: "LRCLIB"})).toHaveAttribute("href", "https://lrclib.net");
});

test("LRCLIB không có lời: báo chưa tìm thấy", async () => {
    findLyrics.mockResolvedValue(null);
    withSong(song);
    render(<LyricsPlay/>);
    expect(await screen.findByText("Chưa tìm thấy lời cho bài này.")).toBeTruthy();
});

test("lời không theo giây: hiện lời, không tô dòng nào, không cho chỉnh lệch", async () => {
    mockAudioTime = {current: 150, duration: 200};
    findLyrics.mockResolvedValue({synced: false, lines: [{time: null, text: "a"}, {time: null, text: "b"}]});
    withSong(song);
    render(<LyricsPlay/>);
    expect(await screen.findByText("b")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("a")).not.toHaveAttribute("aria-current");
    expect(screen.queryByRole("button", {name: "Lời bị lệch?"})).toBeNull();
});

test("đổi bài thì bỏ kết quả của bài cũ đến muộn", async () => {
    let resolveOld;
    findLyrics.mockImplementationOnce(() => new Promise((r) => { resolveOld = r; }))
        .mockResolvedValueOnce({synced: true, lines: [{time: 0, text: "lời bài mới"}]});
    withSong(song);
    const {rerender} = render(<LyricsPlay/>);
    withSong({...song, songId: 2, title: "Bài Mới"});
    rerender(<LyricsPlay/>);
    expect(await screen.findByText("lời bài mới")).toBeTruthy();
    resolveOld({synced: true, lines: [{time: 0, text: "lời bài cũ"}]});
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText("lời bài cũ")).toBeNull();
});

describe("lời theo giây", () => {
    const synced = {synced: true, shareable: true, timing: [], lines: [{time: 8, text: "câu hai"}, {time: 16, text: "câu ba"}, {time: 24, text: "câu bốn"}]};
    const open = async () => fireEvent.click(await screen.findByRole("button", {name: "Lời bị lệch?"}));
    const singing = (text) => fireEvent.click(screen.getByRole("button", {name: `Đang hát câu này: ${text}`}));
    const press = (name) => fireEvent.click(screen.getByRole("button", {name}));
    const line = (text) => screen.getByRole("button", {name: text});
    const status = () => screen.getByRole("status").textContent;
    const at = (current, rerender) => {
        mockAudioTime = {current, duration: 228};
        rerender?.(<LyricsPlay/>);
    };

    beforeEach(() => {
        at(25);
        findLyrics.mockResolvedValue(synced);
        withSong(song);
    });

    test("bấm vào câu thì tua tới câu đó và phát, kể cả khi đang canh; lời không dịch", async () => {
        render(<LyricsPlay/>);
        fireEvent.click(await screen.findByRole("button", {name: "câu ba"}));
        expect(player.seek).toHaveBeenLastCalledWith(16);
        expect(toggleIsPlayingSong).toHaveBeenLastCalledWith(true);
        await open();
        press("câu hai");
        expect(player.seek).toHaveBeenLastCalledWith(8);
        expect(status()).toBe("Lệch: 0,0 giây");
        singing("câu bốn");
        press("câu hai");
        expect(player.seek).toHaveBeenLastCalledWith(9);
    });

    test("báo câu đang hát thì cả bài dịch theo, mở lại bài vẫn nhớ", async () => {
        const {unmount} = render(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
        await open();
        singing("câu hai");
        expect(line("câu hai")).toHaveAttribute("aria-current", "true");
        expect(status()).toBe("Lệch: +17,0 giây");
        unmount();
        render(<LyricsPlay/>);
        expect(await screen.findByText("câu hai")).toHaveAttribute("aria-current", "true");
    });

    test("mốc thứ hai chỉ tính lại từ câu đó trở đi; Hoàn tác trả lại như cũ", async () => {
        at(10);
        const {rerender} = render(<LyricsPlay/>);
        await open();
        singing("câu hai"); // cả bài +2: 10, 18, 26
        at(60, rerender);
        singing("câu ba"); // từ câu ba +44: 60, 68
        expect(status()).toBe("Lệch: +44,0 giây");
        at(59, rerender);
        expect(line("câu hai")).toHaveAttribute("aria-current", "true");
        expect(status()).toBe("Lệch: +2,0 giây");
        press("câu bốn");
        expect(player.seek).toHaveBeenLastCalledWith(68);
        press("Hoàn tác");
        press("câu bốn");
        expect(player.seek).toHaveBeenLastCalledWith(26);
        press("Hoàn tác");
        expect(status()).toBe("Lệch: 0,0 giây");
        expect(screen.getByRole("button", {name: "Hoàn tác"})).toBeDisabled();
    });

    test.each([25.06, 25.05, 25.149, 0.06, 0.08])("làm tròn độ lệch không làm tô nhầm câu trước (đang ở giây %s)", async (current) => {
        at(current);
        render(<LyricsPlay/>);
        await open();
        singing("câu ba");
        expect(line("câu ba")).toHaveAttribute("aria-current", "true");
    });

    test("tinh chỉnh 0,5 giây và về lời gốc", async () => {
        render(<LyricsPlay/>);
        await open();
        press("Muộn hơn 0,5s");
        press("Muộn hơn 0,5s");
        press("Muộn hơn 0,5s");
        expect(line("câu ba")).toHaveAttribute("aria-current", "true");
        expect(status()).toBe("Lệch: +1,5 giây");
        press("Sớm hơn 0,5s");
        expect(line("câu bốn")).toHaveAttribute("aria-current", "true");
        press("Về lời gốc");
        expect(status()).toBe("Lệch: 0,0 giây");
    });

    test("mốc của bài này không áp vào bài khác, bảng chỉnh đóng lại", async () => {
        const {rerender} = render(<LyricsPlay/>);
        await open();
        singing("câu hai");
        withSong({...song, songId: 2, externalId: "BBBBBBBBBBB"});
        rerender(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
        expect(screen.queryByRole("group", {name: "Chỉnh lệch lời"})).toBeNull();
    });

    test("độ lệch lưu từ bản cũ vẫn dùng được khi chưa có bản chung; localStorage hỏng thì bỏ qua", async () => {
        localStorage.setItem("lyricsOffsets", JSON.stringify({"YOUTUBE:AAAAAAAAAAA": 17}));
        const {unmount} = render(<LyricsPlay/>);
        expect(await screen.findByText("câu hai")).toHaveAttribute("aria-current", "true");
        unmount();
        localStorage.setItem("lyricsOffsets", "không phải json");
        localStorage.setItem("lyricsTiming", "hỏng");
        render(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
    });

    test("bản chung áp cho mọi người; người nghe tự canh được và quay lại bản chung được", async () => {
        localStorage.setItem("lyricsOffsets", JSON.stringify({"YOUTUBE:AAAAAAAAAAA": 1})); // cũ: nhường bản chung
        findLyrics.mockResolvedValue({...synced, timing: [{at: 8, shift: 17}]});
        render(<LyricsPlay/>);
        expect(await screen.findByText("câu hai")).toHaveAttribute("aria-current", "true");
        await open();
        expect(screen.queryByRole("button", {name: "Lưu cho mọi người"})).toBeNull();
        press("Về lời gốc");
        expect(line("câu bốn")).toHaveAttribute("aria-current", "true");
        press("Dùng bản chung");
        expect(status()).toBe("Lệch: +17,0 giây");
    });

    test("quản trị viên, trợ lý lưu cho mọi người; lỗi thì giữ bản đang canh", async () => {
        withRoles("ROLE_ASSISTANT");
        shareTiming.mockRejectedValueOnce({response: {status: 409, data: {message: "Bài đã đổi sang video khác"}}}).mockResolvedValueOnce();
        render(<LyricsPlay/>);
        await open();
        const save = () => screen.getByRole("button", {name: "Lưu cho mọi người"});
        expect(save()).toBeDisabled();
        singing("câu hai");
        await act(async () => { fireEvent.click(save()); });
        expect(toast.error).toHaveBeenCalledWith("Bài đã đổi sang video khác");
        expect(status()).toBe("Lệch: +17,0 giây");
        await act(async () => { fireEvent.click(save()); });
        expect(shareTiming).toHaveBeenLastCalledWith(song, [{at: 8, shift: 17}]);
        expect(toast.success).toHaveBeenCalled();
        expect(screen.queryByRole("group", {name: "Chỉnh lệch lời"})).toBeNull();
        expect(line("câu hai")).toHaveAttribute("aria-current", "true");
        expect(JSON.parse(localStorage.getItem("lyricsTiming"))).toEqual({});
    });
});
