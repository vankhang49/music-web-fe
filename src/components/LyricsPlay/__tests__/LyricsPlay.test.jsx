import React from "react";
import "@testing-library/jest-dom";
import {render, screen} from "@testing-library/react";
import {LyricsPlay} from "../LyricsPlay";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";
import {findLyrics} from "../../../core/lyrics/lrclib";

let mockAudioTime = {current: 0, duration: 200};
jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/lyrics/lrclib", () => ({findLyrics: jest.fn()}));
jest.mock("../../../ui", () => ({
    cn: (...a) => a.filter(Boolean).join(" "),
    useAudioTime: () => mockAudioTime,
}));

const song = {songId: 1, title: "Bài Thử", source: "YOUTUBE", externalId: "AAAAAAAAAAA", lyrics: null, artists: []};
const withSong = (s) => usePlayMusic.mockReturnValue({playSongList: [s], songIndexList: 0});

beforeEach(() => {
    mockAudioTime = {current: 0, duration: 200};
    findLyrics.mockReset();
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

test("lời không theo giây: chia đều theo thời lượng", async () => {
    mockAudioTime = {current: 150, duration: 200};
    findLyrics.mockResolvedValue({synced: false, lines: [{time: null, text: "a"}, {time: null, text: "b"}]});
    withSong(song);
    render(<LyricsPlay/>);
    expect(await screen.findByText("b")).toHaveAttribute("aria-current", "true");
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
