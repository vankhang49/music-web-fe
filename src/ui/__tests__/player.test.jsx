import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, act, renderHook } from "@testing-library/react";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { MemoryRouter } from "react-router-dom";
import { usePlayerSettings, AudioEngine, MiniPlayer, NowPlaying } from "../index";

// PlayMusicContext giả: chỉ thay usePlayMusic, không đụng code thật của context.
jest.mock("../../core/contexts/PlayMusicContext", () => ({ usePlayMusic: jest.fn() }));

const KEY = "audioPlayerState";
const song = { songId: 1, title: "Bài thử", songUrl: "http://localhost/a.mp3", coverImageUrl: null, artists: [{ artistId: 1, artistName: "Nghệ sĩ A" }] };

function fakeContext(overrides = {}) {
  const ctx = {
    player: null,
    registerAdapter: jest.fn(),
    isPlayingSong: false,
    playSongList: [song],
    songIndexList: 0,
    toggleIsPlayingSong: jest.fn(),
    changeSongIndex: jest.fn(),
    ...overrides,
  };
  usePlayMusic.mockReturnValue(ctx);
  return ctx;
}

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test("usePlayerSettings: audioPlayerState hỏng ('{') → mặc định", () => {
  localStorage.setItem(KEY, "{");
  jest.spyOn(console, "error").mockImplementation(() => {});
  const { result } = renderHook(() => usePlayerSettings());
  expect(result.current.random).toBe(false);
  expect(result.current.loop).toBe(0);
  expect(result.current.volume).toBe(1);
  expect(result.current.previousVolume).toBe(1);
});

test("usePlayerSettings: setVolume(0.4) ghi {..., volume:0.4} vào audioPlayerState", () => {
  const { result } = renderHook(() => usePlayerSettings());
  act(() => result.current.setVolume(0.4));
  expect(result.current.volume).toBe(0.4);
  expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ random: false, loop: 0, volume: 0.4, previousVolume: 1 });
});

test("usePlayerSettings: giữ trường từ dữ liệu cũ của lvq", () => {
  localStorage.setItem(KEY, '{"random":true,"loop":1,"volume":0.5,"previousVolume":0.7}');
  const { result } = renderHook(() => usePlayerSettings());
  expect(result.current.random).toBe(true);
  expect(result.current.loop).toBe(1);
  expect(result.current.volume).toBe(0.5);
  expect(result.current.previousVolume).toBe(0.7);
});

test.each([
  ['{"volume":"abc"}'],
  ['{"volume":2}'],
  ['{"volume":-1,"previousVolume":"x"}'],
  ['{"volume":null,"previousVolume":5}'],
  ['{"random":"yes","loop":7}'],
  ['{"loop":"1","random":1}'],
  ['[1,2]'],
  ['null'],
  ['"chuoi"'],
])("usePlayerSettings: audioPlayerState sai kiểu/miền %s → mặc định từng trường", (raw) => {
  localStorage.setItem(KEY, raw);
  const { result } = renderHook(() => usePlayerSettings());
  expect(result.current.random).toBe(false);
  expect(result.current.loop).toBe(0);
  expect(result.current.volume).toBe(1);
  expect(result.current.previousVolume).toBe(1);
});

test("usePlayerSettings: chỉ thay trường hỏng, giữ trường hợp lệ", () => {
  localStorage.setItem(KEY, '{"random":true,"loop":2,"volume":"abc","previousVolume":0.3}');
  const { result } = renderHook(() => usePlayerSettings());
  expect(result.current).toMatchObject({ random: true, loop: 2, volume: 1, previousVolume: 0.3 });
});

test("usePlayerSettings: setVolume kẹp vào [0,1], bỏ qua giá trị không phải số", () => {
  const { result } = renderHook(() => usePlayerSettings());
  act(() => result.current.setVolume(2));
  expect(result.current.volume).toBe(1);
  act(() => result.current.setVolume(-0.5));
  expect(result.current.volume).toBe(0);
  act(() => result.current.setVolume(0.3));
  act(() => result.current.setVolume("abc"));
  expect(result.current.volume).toBe(0.3);
  act(() => result.current.setVolume(NaN));
  expect(result.current.volume).toBe(0.3);
});

test.each([['{"volume":"abc"}'], ['{"volume":2}']])("AudioEngine không ném lỗi khi audioPlayerState là %s", (raw) => {
  localStorage.setItem(KEY, raw);
  fakeContext();
  const { container } = render(<AudioEngine onEnded={() => {}} />);
  expect(container.querySelector("audio").volume).toBe(1);
});

test("AudioEngine loop=1 → audio.loop true", () => {
  localStorage.setItem(KEY, '{"random":false,"loop":1,"volume":0.5,"previousVolume":1}');
  const ctx = fakeContext();
  const { container } = render(<AudioEngine onEnded={() => {}} />);
  const audios = container.querySelectorAll("audio");
  expect(audios.length).toBe(1);
  // Bộ phát đăng ký phải điều khiển đúng thẻ <audio> duy nhất này.
  expect(ctx.registerAdapter).toHaveBeenCalledWith("audio", expect.objectContaining({ kind: "audio" }));
  const adapter = ctx.registerAdapter.mock.calls[0][1];
  adapter.seek(12);
  expect(audios[0].currentTime).toBe(12);
  expect(audios[0].loop).toBe(true);
  expect(audios[0].volume).toBe(0.5);
});

test("MiniPlayer nút phát gọi toggleIsPlayingSong(true) khi đang dừng", () => {
  const ctx = fakeContext({ isPlayingSong: false });
  render(<MiniPlayer variant="bar" />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole("button", { name: "Phát" }));
  expect(ctx.toggleIsPlayingSong).toHaveBeenCalledWith(true);
});

test.each([
  [{ variant: "bar" }],
  [{ variant: "bar", compact: true }],
  [{ variant: "floating" }],
  [{ variant: "card" }],
])("MiniPlayer %j: tên ca sĩ là link tới trang nghệ sĩ, nằm ngoài nút và không mở trình phát", (props) => {
  fakeContext();
  const onOpen = jest.fn();
  const { container } = render(<MiniPlayer {...props} onOpenNowPlaying={onOpen} />, { wrapper: MemoryRouter });
  const link = screen.getByRole("link", { name: "Nghệ sĩ A" });
  expect(link).toHaveAttribute("href", `/artists/${encodeURIComponent("Nghệ sĩ A")}`);
  expect(container.querySelector("button a")).toBeNull();
  fireEvent.click(link);
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Mở trình phát" }));
  expect(onOpen).toHaveBeenCalled();
});

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

test("AudioEngine: play() bị từ chối (autoplay chặn) → toggleIsPlayingSong(false)", async () => {
  window.HTMLMediaElement.prototype.play.mockImplementation(() => Promise.reject(Object.assign(new Error("blocked"), { name: "NotAllowedError" })));
  const ctx = fakeContext({ isPlayingSong: true });
  render(<AudioEngine onEnded={() => {}} />);
  await flush();
  expect(ctx.toggleIsPlayingSong).toHaveBeenCalledWith(false);
});

test("AudioEngine: AbortError (đổi bài nhanh) → không dừng context", async () => {
  window.HTMLMediaElement.prototype.play.mockImplementation(() => Promise.reject(Object.assign(new Error("abort"), { name: "AbortError" })));
  const ctx = fakeContext({ isPlayingSong: true });
  render(<AudioEngine onEnded={() => {}} />);
  await flush();
  expect(ctx.toggleIsPlayingSong).not.toHaveBeenCalled();
});

const renderNowPlaying = (extra) => {
  fakeContext({ playSongList: [{ ...song, ...extra }] });
  render(
    <MemoryRouter>
      <NowPlaying open onClose={() => {}} />
    </MemoryRouter>
  );
};

test("NowPlaying bài Jamendo: dòng nguồn với link Giấy phép", () => {
  renderNowPlaying({ source: "JAMENDO", externalId: "123", licenseUrl: "https://creativecommons.org/licenses/by/3.0/" });
  const link = screen.getByRole("link", { name: "Giấy phép" });
  expect(link).toHaveAttribute("href", "https://creativecommons.org/licenses/by/3.0/");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(link.parentElement.textContent).toBe("Nguồn: Jamendo · Giấy phép");
});

test.each([[null], [""], ["javascript:alert(1)"], ["//x.test/l"]])("NowPlaying bài Jamendo, licenseUrl %j → chỉ có Nguồn: Jamendo", (licenseUrl) => {
  renderNowPlaying({ source: "JAMENDO", externalId: "123", licenseUrl });
  expect(screen.getByText("Nguồn: Jamendo")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Giấy phép" })).toBeNull();
});

test("NowPlaying bài YouTube: link Xem trên YouTube", () => {
  renderNowPlaying({ source: "YOUTUBE", externalId: "dQw4w9WgXcQ", songUrl: null });
  const link = screen.getByRole("link", { name: "Xem trên YouTube" });
  expect(link).toHaveAttribute("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

test.each([[{ source: "YOUTUBE", externalId: null }], [{ source: null }]])("NowPlaying %j → không có dòng nguồn", (extra) => {
  renderNowPlaying(extra);
  expect(screen.queryByText(/Nguồn:|YouTube/)).toBeNull();
});
