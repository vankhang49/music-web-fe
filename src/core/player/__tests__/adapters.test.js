import { createAudioAdapter, sourceKindOf } from "../adapters";

function setup() {
  const el = document.createElement("audio");
  el.play = jest.fn(() => Promise.resolve());
  el.pause = jest.fn();
  return { el, player: createAudioAdapter(el) };
}
const fire = (el, type) => el.dispatchEvent(new Event(type));

test("on('ended') nhận sự kiện, unsubscribe gỡ được listener", () => {
  const { el, player } = setup();
  const fn = jest.fn();
  const off = player.on("ended", fn);
  fire(el, "ended");
  expect(fn).toHaveBeenCalledTimes(1);
  off();
  fire(el, "ended");
  expect(fn).toHaveBeenCalledTimes(1);
});

test("seek, setVolume (kẹp [0,1]), thời gian và thời lượng", () => {
  const { el, player } = setup();
  player.seek(30);
  expect(el.currentTime).toBe(30);
  expect(player.getCurrentTime()).toBe(30);
  player.setVolume(0.5);
  expect(el.volume).toBe(0.5);
  player.setVolume(2);
  expect(el.volume).toBe(1);
  expect(player.getDuration()).toBe(0); // jsdom: duration là NaN
  Object.defineProperty(el, "duration", { value: 120, configurable: true });
  expect(player.getDuration()).toBe(120);
});

test("play/pause/isPaused chuyển xuống thẻ audio; play luôn trả Promise", async () => {
  const { el, player } = setup();
  el.play = jest.fn(() => undefined);
  await expect(player.play()).resolves.toBeUndefined();
  el.play = jest.fn(() => { throw new Error("hỏng"); });
  await expect(player.play()).rejects.toThrow("hỏng");
  player.pause();
  expect(el.pause).toHaveBeenCalled();
  expect(player.isPaused()).toBe(true);
  expect(player.kind).toBe("audio");
});

test("'loadedmetadata' báo cả khi durationchange/emptied", () => {
  const { el, player } = setup();
  const fn = jest.fn();
  const off = player.on("loadedmetadata", fn);
  ["loadedmetadata", "durationchange", "emptied"].forEach((t) => fire(el, t));
  expect(fn).toHaveBeenCalledTimes(3);
  off();
  fire(el, "emptied");
  expect(fn).toHaveBeenCalledTimes(3);
});

test("'pause' do hết bài không được báo (đã có 'ended')", () => {
  const { el, player } = setup();
  const fn = jest.fn();
  player.on("pause", fn);
  Object.defineProperty(el, "ended", { value: true, configurable: true });
  fire(el, "pause");
  expect(fn).not.toHaveBeenCalled();
  Object.defineProperty(el, "ended", { value: false, configurable: true });
  fire(el, "pause");
  expect(fn).toHaveBeenCalledTimes(1);
});

test("sourceKindOf", () => {
  expect(sourceKindOf({ source: "YOUTUBE" })).toBe("youtube");
  expect(sourceKindOf({ source: "JAMENDO" })).toBe("audio");
  expect(sourceKindOf({ songUrl: "x" })).toBe("audio");
  expect(sourceKindOf(undefined)).toBe("audio");
});
