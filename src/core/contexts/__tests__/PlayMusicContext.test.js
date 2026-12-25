import React from "react";
import { render, act } from "@testing-library/react";
import { toast } from "react-toastify";
import { PlayMusicProvider, usePlayMusic } from "../PlayMusicContext";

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

test("chưa có bộ phát cho nguồn của bài: xử lý như lỗi phát, không ném lỗi", async () => {
  const fake = setup(undefined, [{ songId: 3, source: "YOUTUBE", externalId: "abcdefghijk" }]);
  await toggle(true);
  expect(ctx.player).toBeNull();
  expect(ctx.isPlayingSong).toBe(false);
  expect(fake.play).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledTimes(1);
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
