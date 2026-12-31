import { createYouTubeAdapter, PLAY_TIMEOUT_MS } from "../youtubeAdapter";

// YT.Player giả: chỉ ghi lại lời gọi; trạng thái do test tự bắn qua handleStateChange.
function fakeYT() {
  return {
    playVideo: jest.fn(),
    pauseVideo: jest.fn(),
    seekTo: jest.fn(),
    setVolume: jest.fn(),
    loadVideoById: jest.fn(),
    cueVideoById: jest.fn(),
    getCurrentTime: jest.fn(() => 12),
    getDuration: jest.fn(() => 180),
  };
}

afterEach(() => jest.useRealTimers());

test("kind là youtube; trạng thái 1 → 'play', 2 → 'pause', 0 → 'ended'", () => {
  const a = createYouTubeAdapter(fakeYT());
  expect(a.kind).toBe("youtube");
  const fns = { play: jest.fn(), pause: jest.fn(), ended: jest.fn() };
  Object.entries(fns).forEach(([ev, fn]) => a.on(ev, fn));
  a.handleStateChange(1);
  expect(fns.play).toHaveBeenCalledTimes(1);
  expect(a.isPaused()).toBe(false);
  a.handleStateChange(2);
  expect(fns.pause).toHaveBeenCalledTimes(1);
  expect(a.isPaused()).toBe(true);
  a.handleStateChange(0);
  expect(fns.ended).toHaveBeenCalledTimes(1);
});

test("onError(150) → 'error'; hủy đăng ký thì không nhận nữa", () => {
  const a = createYouTubeAdapter(fakeYT());
  const fn = jest.fn();
  const off = a.on("error", fn);
  a.handleError(150);
  expect(fn).toHaveBeenCalledTimes(1);
  off();
  a.handleError(150);
  expect(fn).toHaveBeenCalledTimes(1);
});

test("play() resolve khi nhận trạng thái PLAYING", async () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  const p = a.play();
  expect(yt.playVideo).toHaveBeenCalledTimes(1);
  a.handleStateChange(1);
  await expect(p).resolves.toBeUndefined();
});

test("play() reject NotAllowedError sau 4 giây nếu không có trạng thái 1", async () => {
  jest.useFakeTimers();
  const a = createYouTubeAdapter(fakeYT());
  const p = a.play();
  const done = jest.fn();
  p.catch(done);
  jest.advanceTimersByTime(PLAY_TIMEOUT_MS - 1);
  await Promise.resolve();
  expect(done).not.toHaveBeenCalled();
  expect(PLAY_TIMEOUT_MS).toBe(4000);
  jest.advanceTimersByTime(1);
  await expect(p).rejects.toMatchObject({ name: "NotAllowedError" });
});

test("pause() khi play() đang chờ → reject AbortError (không bị coi là lỗi phát)", async () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  const p = a.play();
  a.pause();
  expect(yt.pauseVideo).toHaveBeenCalled();
  await expect(p).rejects.toMatchObject({ name: "AbortError" });
});

test("seek(30) gọi seekTo(30, true); setVolume đổi 0..1 sang 0..100", () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  a.seek(30);
  expect(yt.seekTo).toHaveBeenCalledWith(30, true);
  a.setVolume(0.42);
  expect(yt.setVolume).toHaveBeenLastCalledWith(42);
  a.setVolume(3);
  expect(yt.setVolume).toHaveBeenLastCalledWith(100);
  expect(a.getCurrentTime()).toBe(12);
  expect(a.getDuration()).toBe(180);
});

test("load(): đang phát thì loadVideoById, không thì cueVideoById", () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  a.load("AAAAAAAAAAA");
  expect(yt.cueVideoById).toHaveBeenCalledWith("AAAAAAAAAAA");
  a.handleStateChange(1);
  a.load("BBBBBBBBBBB");
  expect(yt.loadVideoById).toHaveBeenCalledWith("BBBBBBBBBBB");
});

test("'timeupdate' được bắn theo chu kỳ pollMs khi đang phát, dừng khi hủy đăng ký", () => {
  jest.useFakeTimers();
  const a = createYouTubeAdapter(fakeYT(), { pollMs: 100 });
  const fn = jest.fn();
  const off = a.on("timeupdate", fn);
  jest.advanceTimersByTime(300);
  expect(fn).not.toHaveBeenCalled(); // chưa phát
  a.handleStateChange(1);
  jest.advanceTimersByTime(300);
  expect(fn).toHaveBeenCalledTimes(3);
  off();
  jest.advanceTimersByTime(300);
  expect(fn).toHaveBeenCalledTimes(3);
  expect(jest.getTimerCount()).toBe(0);
});

// YouTube thật báo lỗi 2 nếu gọi playVideo ngay sau cueVideoById, trước khi video nạp xong (CUED).
test("play() ngay sau load() (cue) chờ trạng thái CUED rồi mới gọi playVideo", async () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  a.load("abc");
  expect(yt.cueVideoById).toHaveBeenCalledWith("abc");
  const p = a.play();
  expect(yt.playVideo).not.toHaveBeenCalled();
  a.handleStateChange(-1);
  expect(yt.playVideo).not.toHaveBeenCalled();
  a.handleStateChange(5);
  expect(yt.playVideo).toHaveBeenCalledTimes(1);
  a.handleStateChange(1);
  await expect(p).resolves.toBeUndefined();
});

test("play() khi video đã CUED thì gọi playVideo ngay", () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  a.load("abc");
  a.handleStateChange(5);
  a.play();
  expect(yt.playVideo).toHaveBeenCalledTimes(1);
});

test("pause() trong lúc chờ CUED thì không tự phát khi CUED tới", () => {
  const yt = fakeYT();
  const a = createYouTubeAdapter(yt);
  a.load("abc");
  a.play().catch(() => {});
  a.pause();
  a.handleStateChange(5);
  expect(yt.playVideo).not.toHaveBeenCalled();
});
