import React from "react";
import { render, act } from "@testing-library/react";
import { toast } from "react-toastify";
import { ADAPTER_READY_TIMEOUT_MS, PlayMusicProvider, usePlayMusic } from "../PlayMusicContext";

jest.mock("react-toastify", () => ({ toast: { error: jest.fn() } }));
jest.mock("../../../data", () => ({ songsData: [] }));

let ctx;
function Probe() {
  ctx = usePlayMusic();
  return null;
}

const domError = (name) => Object.assign(new Error(name), { name });
const song = { songId: 1, title: "Bài thử 1", songUrl: "/fake.mp3" };

function fakeAdapter(play = () => Promise.resolve(), kind = "audio") {
  const listeners = {};
  const a = {
    kind,
    paused: true,
    play: jest.fn(() => { a.paused = false; return play(); }),
    pause: jest.fn(() => { a.paused = true; }),
    seek: jest.fn(),
    setVolume: jest.fn(),
    getCurrentTime: () => 0,
    getDuration: () => 0,
    isPaused: () => a.paused,
    on: (ev, fn) => {
      (listeners[ev] ||= new Set()).add(fn);
      return () => listeners[ev].delete(fn);
    },
    emit: (ev) => act(() => { listeners[ev]?.forEach((fn) => fn()); }),
    count: (ev) => listeners[ev]?.size || 0,
  };
  return a;
}

function setup(play, songs = [song]) {
  render(<PlayMusicProvider><Probe /></PlayMusicProvider>);
  const fake = fakeAdapter(play);
  act(() => {
    ctx.registerAdapter("audio", fake);
    ctx.addSongList(songs);
  });
  return fake;
}

const toggle = (state) => act(async () => { ctx.toggleIsPlayingSong(state); });

beforeEach(() => toast.error.mockClear());

test("play() bị từ chối vì nguồn hỏng: về trạng thái dừng và báo người dùng, không có lỗi chưa bắt", async () => {
  setup(() => Promise.reject(domError("NotSupportedError")));
  await toggle(true);
  expect(ctx.isPlayingSong).toBe(false);
  expect(toast.error).toHaveBeenCalledTimes(1);
  expect(toast.error).toHaveBeenCalledWith("Không phát được bài này", { toastId: "play-error" });
});

test("AbortError (đổi bài nhanh) thì bỏ qua: không báo lỗi, không đổi trạng thái", async () => {
  setup(() => Promise.reject(domError("AbortError")));
  await toggle(true);
  expect(ctx.isPlayingSong).toBe(true);
  expect(toast.error).not.toHaveBeenCalled();
});

test("phát được thì giữ trạng thái đang phát; dừng thì gọi pause()", async () => {
  const fake = setup();
  await toggle(true);
  expect(ctx.isPlayingSong).toBe(true);
  expect(fake.play).toHaveBeenCalledTimes(1);
  expect(toast.error).not.toHaveBeenCalled();
  await toggle(false);
  expect(ctx.isPlayingSong).toBe(false);
  expect(fake.pause).toHaveBeenCalled();
});

test("bài không có source, songUrl rỗng: bấm phát → dừng và toast 1 lần", async () => {
  const fake = setup(undefined, [{ songId: 1, songUrl: "" }]);
  await toggle(true);
  expect(ctx.isPlayingSong).toBe(false);
  expect(toast.error).toHaveBeenCalledTimes(1);
  expect(fake.play).not.toHaveBeenCalled();
});

test("chuyển sang bài không phát được (changeSongIndex): dừng bài cũ, toast 1 lần", async () => {
  const fake = setup(undefined, [song, { songId: 2, songUrl: "" }]);
  await toggle(true);
  await act(async () => { ctx.changeSongIndex(1); });
  expect(ctx.isPlayingSong).toBe(false);
  expect(fake.paused).toBe(true);
  expect(toast.error).toHaveBeenCalledTimes(1);
});

describe("bộ phát của nguồn chưa sẵn sàng", () => {
  const ytSong = { songId: 3, source: "YOUTUBE", externalId: "abcdefghijk" };
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("chờ có giới hạn: quá hạn vẫn chưa có bộ phát → dừng và toast, không ném lỗi", async () => {
    const fake = setup(undefined, [ytSong]);
    await toggle(true);
    expect(ctx.player).toBeNull();
    // Đang chờ bộ phát YouTube nạp: chưa báo lỗi.
    expect(ctx.isPlayingSong).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(ADAPTER_READY_TIMEOUT_MS - 1));
    expect(ctx.isPlayingSong).toBe(true);
    act(() => jest.advanceTimersByTime(1));
    expect(ctx.isPlayingSong).toBe(false);
    expect(fake.play).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("chọn bài YouTube bằng changeSongIndex khi chưa có bộ phát: cũng chờ rồi báo lỗi", async () => {
    setup(undefined, [song, ytSong]);
    await act(async () => { ctx.changeSongIndex(1); });
    expect(ctx.isPlayingSong).toBe(true);
    act(() => jest.advanceTimersByTime(ADAPTER_READY_TIMEOUT_MS));
    expect(ctx.isPlayingSong).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("bộ phát sẵn sàng trước hạn → không báo lỗi", async () => {
    setup(undefined, [ytSong]);
    await toggle(true);
    act(() => jest.advanceTimersByTime(ADAPTER_READY_TIMEOUT_MS / 2));
    act(() => ctx.registerAdapter("youtube", fakeAdapter(undefined, "youtube")));
    act(() => jest.advanceTimersByTime(ADAPTER_READY_TIMEOUT_MS * 2));
    expect(ctx.isPlayingSong).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("đang chờ mà người dùng bấm dừng → hủy chờ, không báo lỗi", async () => {
    setup(undefined, [ytSong]);
    await toggle(true);
    await toggle(false);
    act(() => jest.advanceTimersByTime(ADAPTER_READY_TIMEOUT_MS * 2));
    expect(toast.error).not.toHaveBeenCalled();
  });
});

test("chỉ một nguồn phát: bài audio thì dừng YouTube, bài YouTube thì dừng audio", () => {
  const audio = setup(undefined, [song, { songId: 3, source: "YOUTUBE", externalId: "abcdefghijk" }]);
  const yt = fakeAdapter(undefined, "youtube");
  act(() => ctx.registerAdapter("youtube", yt));
  expect(yt.pause).toHaveBeenCalled();
  audio.pause.mockClear();
  yt.pause.mockClear();
  act(() => ctx.changeSongIndex(1));
  expect(audio.pause).toHaveBeenCalled();
  expect(yt.pause).not.toHaveBeenCalled();
  audio.pause.mockClear();
  act(() => ctx.changeSongIndex(0));
  expect(yt.pause).toHaveBeenCalled();
  expect(audio.pause).not.toHaveBeenCalled();
});

test("play() của bài đã bị bỏ qua mới bị từ chối → không báo lỗi, không dừng bài mới", async () => {
  let rejectOld;
  const fake = setup(() => new Promise((_, reject) => { rejectOld = reject; }), [song, { songId: 2, songUrl: "/fake2.mp3" }]);
  await toggle(true);
  await act(async () => { ctx.changeSongIndex(1); });
  fake.play.mockImplementation(() => Promise.resolve());
  await act(async () => { rejectOld(domError("NotSupportedError")); });
  expect(ctx.isPlayingSong).toBe(true);
  expect(toast.error).not.toHaveBeenCalled();
});

test("player là bộ phát theo nguồn của bài hiện tại", () => {
  const audio = setup(undefined, [song, { songId: 3, source: "YOUTUBE" }]);
  const yt = fakeAdapter(undefined, "youtube");
  act(() => ctx.registerAdapter("youtube", yt));
  expect(ctx.player).toBe(audio);
  act(() => ctx.changeSongIndex(1));
  expect(ctx.player).toBe(yt);
  expect(audio.count("play")).toBe(0);
  expect(yt.count("play")).toBe(1);
  act(() => ctx.registerAdapter("youtube", null));
  expect(ctx.player).toBeNull();
  expect(yt.count("play")).toBe(0);
});

test("adapter phát 'error' khi đang phát → dừng và toast; khi không phát thì im lặng", async () => {
  const fake = setup();
  fake.emit("error");
  expect(toast.error).not.toHaveBeenCalled();
  await toggle(true);
  fake.emit("error");
  expect(ctx.isPlayingSong).toBe(false);
  expect(toast.error).toHaveBeenCalledTimes(1);
});

test("isPlayingSong đồng bộ theo sự kiện play/pause, bỏ qua sự kiện đã cũ", () => {
  const fake = setup();
  fake.paused = false;
  fake.emit("play");
  expect(ctx.isPlayingSong).toBe(true);
  fake.emit("pause"); // đến muộn, thẻ đã phát lại
  expect(ctx.isPlayingSong).toBe(true);
  fake.paused = true;
  fake.emit("pause");
  expect(ctx.isPlayingSong).toBe(false);
  fake.emit("play"); // đến muộn, thẻ đã dừng
  expect(ctx.isPlayingSong).toBe(false);
});

describe("insertNext", () => {
  const s = (songId) => ({ songId, songUrl: `/${songId}.mp3` });
  const ids = () => ctx.playSongList.map((x) => x.songId);
  const insert = (value) => {
    let result;
    act(() => { result = ctx.insertNext(value); });
    return result;
  };

  test("danh sách trống: đặt [song], chỉ số 0, bật phát → started", () => {
    setup(undefined, []);
    act(() => ctx.changeSongIndex(3));
    act(() => ctx.toggleIsPlayingSong(false));
    expect(insert(s(9))).toBe("started");
    expect(ids()).toEqual([9]);
    expect(ctx.songIndexList).toBe(0);
    expect(ctx.isPlayingSong).toBe(true);
  });

  test("chèn ngay sau bài hiện tại, không đổi bài đang phát, không sửa mảng gốc → inserted", () => {
    const list = [s(1), s(2), s(3)];
    setup(undefined, list);
    act(() => ctx.changeSongIndex(1));
    expect(insert(s(9))).toBe("inserted");
    expect(ids()).toEqual([1, 2, 9, 3]);
    expect(ctx.songIndexList).toBe(1);
    expect(list).toHaveLength(3);
  });

  test("bài ngay sau đã cùng songId → skipped", () => {
    setup(undefined, [s(1), s(9)]);
    expect(insert(s(9))).toBe("skipped");
    expect(ids()).toEqual([1, 9]);
  });

  test("gọi hai lần liền trong một nhịp: lần sau thấy danh sách mới", () => {
    setup(undefined, [s(1)]);
    const results = [];
    act(() => { results.push(ctx.insertNext(s(9)), ctx.insertNext(s(9))); });
    expect(results).toEqual(["inserted", "skipped"]);
    expect(ids()).toEqual([1, 9]);
  });
});

describe("danh sách nguồn (isPlayingFrom)", () => {
  const s = (songId) => ({ songId, songUrl: `/${songId}.mp3` });

  test("bài hiện tại đã là bài đó → skipped", () => {
    setup(undefined, [s(1), s(9), s(2)]);
    act(() => ctx.changeSongIndex(1));
    let result;
    act(() => { result = ctx.insertNext(s(9)); });
    expect(result).toBe("skipped");
    expect(ctx.playSongList).toHaveLength(3);
  });

  test("chèn không đổi nguồn; addSongList đổi nguồn", () => {
    const list = [s(1), s(2)];
    setup(undefined, list);
    act(() => { ctx.insertNext(s(9)); });
    expect(ctx.playSongList).not.toBe(list);
    expect(ctx.isPlayingFrom(list)).toBe(true);
    const other = [s(3)];
    act(() => ctx.addSongList(other));
    expect(ctx.isPlayingFrom(list)).toBe(false);
    expect(ctx.isPlayingFrom(other)).toBe(true);
  });

  test("danh sách trống: started thì nguồn là chính [song]", () => {
    setup(undefined, []);
    act(() => { ctx.insertNext(s(9)); });
    expect(ctx.isPlayingFrom(ctx.playSongList)).toBe(true);
  });
});

describe("appendSong", () => {
  const s = (songId) => ({ songId, songUrl: `/${songId}.mp3` });

  test("thêm vào cuối, không đổi bài đang phát, giữ danh sách nguồn → true", () => {
    const list = [s(1), s(2)];
    setup(undefined, list);
    act(() => ctx.changeSongIndex(1));
    let ok;
    act(() => { ok = ctx.appendSong(s(9)); });
    expect(ok).toBe(true);
    expect(ctx.playSongList.map((x) => x.songId)).toEqual([1, 2, 9]);
    expect(ctx.songIndexList).toBe(1);
    expect(ctx.isPlayingFrom(list)).toBe(true);
    expect(list).toHaveLength(2);
  });

  test("bài đã có trong hàng đợi → false, không thêm", () => {
    setup(undefined, [s(1), s(2)]);
    let ok;
    act(() => { ok = ctx.appendSong(s(1)); });
    expect(ok).toBe(false);
    expect(ctx.playSongList).toHaveLength(2);
  });
});
