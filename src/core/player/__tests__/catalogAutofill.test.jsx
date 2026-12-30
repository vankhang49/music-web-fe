import React from "react";
import {render, act} from "@testing-library/react";
import {useCatalogAutofill, setContinuation, getContinuation, clearContinuation} from "../catalogAutofill";
import {usePlayMusic} from "../../contexts/PlayMusicContext";
import {useAuth} from "../../contexts/AuthContext";
import * as catalogService from "../../services/CatalogService";

jest.mock("../../contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../contexts/AuthContext", () => ({useAuth: jest.fn()}));
jest.mock("../../services/CatalogService", () => ({addTrack: jest.fn()}));

const s = (id) => ({songId: id, title: `Bài ${id}`});
const track = (id) => ({itunesTrackId: id, title: `Kho ${id}`});
let state;
const makeState = (queue, index, over = {}) => ({
    playSongList: queue, songIndexList: index,
    isPlayingFrom: (list) => list === queue,
    appendSong: jest.fn(() => true),
    ...over,
});

function Host() {
    useCatalogAutofill();
    return null;
}
const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

beforeEach(() => {
    clearContinuation();
    useAuth.mockReturnValue({status: "authenticated"});
    catalogService.addTrack.mockReset();
});

test("đang phát bài cuối của hàng đợi đã ghi nhớ: thêm đúng một bài kế tiếp từ kho nhạc", async () => {
    const queue = [s(1), s(2)];
    setContinuation(queue, [track(10), track(11)]);
    state = makeState(queue, 1);
    usePlayMusic.mockImplementation(() => state);
    catalogService.addTrack.mockResolvedValue(s(10));
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack).toHaveBeenCalledTimes(1);
    expect(catalogService.addTrack).toHaveBeenCalledWith(10);
    expect(state.appendSong).toHaveBeenCalledWith(s(10));
    expect(getContinuation().tracks.map((t) => t.itunesTrackId)).toEqual([11]);
});

test("chưa tới bài cuối thì chưa thêm", async () => {
    const queue = [s(1), s(2)];
    setContinuation(queue, [track(10)]);
    state = makeState(queue, 0);
    usePlayMusic.mockImplementation(() => state);
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack).not.toHaveBeenCalled();
});

test("đã chuyển sang phát danh sách khác thì không thêm và bỏ ghi nhớ", async () => {
    setContinuation([s(1)], [track(10)]);
    const other = [s(5)];
    state = makeState(other, 0);
    usePlayMusic.mockImplementation(() => state);
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack).not.toHaveBeenCalled();
    expect(getContinuation()).toBeNull();
});

test("khách thì không thêm", async () => {
    useAuth.mockReturnValue({status: "guest"});
    const queue = [s(1)];
    setContinuation(queue, [track(10)]);
    state = makeState(queue, 0);
    usePlayMusic.mockImplementation(() => state);
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack).not.toHaveBeenCalled();
});

test("bài thêm được đã có trong hàng đợi: thử bài kế tiếp, tối đa 2 lần mỗi lượt", async () => {
    const queue = [s(1)];
    setContinuation(queue, [track(10), track(11), track(12)]);
    state = makeState(queue, 0, {appendSong: jest.fn(() => false)});
    usePlayMusic.mockImplementation(() => state);
    catalogService.addTrack.mockResolvedValueOnce(s(1)).mockResolvedValueOnce(s(1));
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack.mock.calls.map((c) => c[0])).toEqual([10, 11]);
    expect(getContinuation().tracks.map((t) => t.itunesTrackId)).toEqual([12]);
});

test("máy chủ báo hết hạn mức (429/503) thì dừng tự thêm", async () => {
    const queue = [s(1)];
    setContinuation(queue, [track(10), track(11)]);
    state = makeState(queue, 0);
    usePlayMusic.mockImplementation(() => state);
    catalogService.addTrack.mockRejectedValue({response: {status: 429}});
    render(<Host/>);
    await flush();
    expect(catalogService.addTrack).toHaveBeenCalledTimes(1);
    expect(getContinuation()).toBeNull();
});
