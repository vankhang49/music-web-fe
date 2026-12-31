import React from "react";
import "@testing-library/jest-dom";
import {fireEvent, render, screen} from "@testing-library/react";
import {LyricsPlay} from "../LyricsPlay";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {findLyrics} from "../../../core/lyrics/lrclib";

let mockAudioTime = {current: 0, duration: 200};
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/lyrics/lrclib", () => ({findLyrics: jest.fn()}));
jest.mock("../../../ui", () => ({
    cn: (...a) => a.filter(Boolean).join(" "),
    useAudioTime: () => mockAudioTime,
    Button: ({variant, size, ...rest}) => <button type="button" {...rest}/>,
}));

const song = {songId: 1, title: "Bài Thử", source: "YOUTUBE", externalId: "AAAAAAAAAAA", lyrics: null, artists: []};
const withSong = (s) => usePlayMusic.mockReturnValue({playSongList: [s], songIndexList: 0});

beforeEach(() => {
    mockAudioTime = {current: 0, duration: 200};
    findLyrics.mockReset();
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

describe("chỉnh lệch lời", () => {
    const synced = {synced: true, lines: [{time: 8, text: "câu hai"}, {time: 16, text: "câu ba"}, {time: 24, text: "câu bốn"}]};
    const open = async () => fireEvent.click(await screen.findByRole("button", {name: "Lời bị lệch?"}));

    beforeEach(() => {
        mockAudioTime = {current: 25, duration: 228};
        findLyrics.mockResolvedValue(synced);
        withSong(song);
    });

    test("bấm vào câu đang nghe thì cả bài dịch theo, mở lại bài vẫn nhớ", async () => {
        const {unmount} = render(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
        await open();
        fireEvent.click(screen.getByRole("button", {name: "câu hai"}));
        expect(screen.getByText("câu hai")).toHaveAttribute("aria-current", "true");
        expect(screen.getByText("câu bốn")).not.toHaveAttribute("aria-current");
        expect(screen.getByRole("status").textContent).toBe("Lệch: +17,0 giây");
        unmount();
        render(<LyricsPlay/>);
        expect(await screen.findByText("câu hai")).toHaveAttribute("aria-current", "true");
    });

    test.each([25.06, 25.05, 25.149, 0.06, 0.08])("làm tròn độ lệch không làm tô nhầm câu trước (đang ở giây %s)", async (current) => {
        mockAudioTime = {current, duration: 228};
        render(<LyricsPlay/>);
        await open();
        fireEvent.click(screen.getByRole("button", {name: "câu ba"}));
        expect(screen.getByText("câu ba")).toHaveAttribute("aria-current", "true");
    });

    test("tinh chỉnh 0,5 giây và đặt lại", async () => {
        render(<LyricsPlay/>);
        await open();
        fireEvent.click(screen.getByRole("button", {name: "Muộn hơn 0,5s"}));
        fireEvent.click(screen.getByRole("button", {name: "Muộn hơn 0,5s"}));
        fireEvent.click(screen.getByRole("button", {name: "Muộn hơn 0,5s"}));
        expect(screen.getByRole("status").textContent).toBe("Lệch: +1,5 giây");
        expect(screen.getByText("câu ba")).toHaveAttribute("aria-current", "true");
        fireEvent.click(screen.getByRole("button", {name: "Sớm hơn 0,5s"}));
        expect(screen.getByText("câu bốn")).toHaveAttribute("aria-current", "true");
        fireEvent.click(screen.getByRole("button", {name: "Đặt lại"}));
        expect(screen.getByRole("status").textContent).toBe("Lệch: 0,0 giây");
    });

    test("chưa mở bảng chỉnh thì bấm vào lời không làm gì", async () => {
        render(<LyricsPlay/>);
        fireEvent.click(await screen.findByText("câu hai"));
        expect(screen.getByText("câu bốn")).toHaveAttribute("aria-current", "true");
    });

    test("độ lệch của bài này không áp vào bài khác, bảng chỉnh đóng lại", async () => {
        const {rerender} = render(<LyricsPlay/>);
        await open();
        fireEvent.click(screen.getByRole("button", {name: "câu hai"}));
        withSong({...song, songId: 2, externalId: "BBBBBBBBBBB"});
        rerender(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
        expect(screen.queryByRole("group", {name: "Chỉnh lệch lời"})).toBeNull();
    });

    test("localStorage hỏng thì coi như không lệch", async () => {
        localStorage.setItem("lyricsOffsets", "không phải json");
        render(<LyricsPlay/>);
        expect(await screen.findByText("câu bốn")).toHaveAttribute("aria-current", "true");
    });
});
