import React from "react";
import "@testing-library/jest-dom";
import { render, screen, act } from "@testing-library/react";
import { PlayMusicProvider, usePlayMusic } from "../../core/contexts/PlayMusicContext";
import { AudioEngine, useAudioTime } from "../music/AudioEngine";
import { usePlayerSettings } from "../music/usePlayerSettings";
import { VideoSlot } from "../music/VideoSlot";

function VideoSlotHost() {
  return <VideoSlot className="card-slot" />;
}

jest.mock("react-toastify", () => ({ toast: { error: jest.fn() } }));

const yt1 = { songId: 11, title: "Video thử một", source: "YOUTUBE", externalId: "AAAAAAAAAAA" };
const yt2 = { songId: 12, title: "Video thử hai", source: "YOUTUBE", externalId: "BBBBBBBBBBB" };
const mp3 = { songId: 13, title: "Bài thử mp3", source: "JAMENDO", songUrl: "/fake.mp3" };

let ctx;
let settings;
function Probe() {
  ctx = usePlayMusic();
  settings = usePlayerSettings();
  return null;
}

// window.YT giả: Player thay phần tử gốc bằng một <iframe>, gọi onStateChange đồng bộ như bản e2e.
let players;
function installFakeYT() {
  players = [];
  window.YT = {
    Player: jest.fn(function Player(el, opts) {
      const iframe = document.createElement("iframe");
      el.replaceWith(iframe);
      const fire = (data) => opts.events.onStateChange({ data, target: p });
      const p = {
        opts,
        iframe,
        playVideo: jest.fn(() => fire(1)),
        pauseVideo: jest.fn(() => fire(2)),
        loadVideoById: jest.fn(() => fire(1)),
        cueVideoById: jest.fn(() => fire(5)),
        seekTo: jest.fn(),
        setVolume: jest.fn(),
        getCurrentTime: jest.fn(() => 0),
        getDuration: jest.fn(() => 100),
        getIframe: () => iframe,
        destroy: jest.fn(),
        fire,
      };
      players.push(p);
      Promise.resolve().then(() => opts.events.onReady({ target: p }));
      return p;
    }),
  };
}

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

async function setup(songs, onEnded = jest.fn()) {
  render(
    <PlayMusicProvider>
      <Probe />
      <AudioEngine onEnded={onEnded} />
    </PlayMusicProvider>
  );
  act(() => ctx.addSongList(songs));
  await act(async () => ctx.changeSongIndex(0));
  await flush();
  return { onEnded, yt: players[0] };
}

beforeEach(() => {
  localStorage.clear();
  installFakeYT();
  jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  jest.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  jest.spyOn(window.HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  delete window.YT;
});

test("bài YouTube: tạo YT.Player (controls=0, playsinline=1, rel=0), đăng ký bộ phát, nạp và phát video", async () => {
  const { yt } = await setup([yt1]);
  expect(window.YT.Player).toHaveBeenCalledTimes(1);
  expect(yt.opts.playerVars).toMatchObject({ controls: 0, playsinline: 1, rel: 0 });
  expect(yt.iframe.tabIndex).toBe(-1);
  expect(ctx.player.kind).toBe("youtube");
  expect(yt.cueVideoById).toHaveBeenCalledWith("AAAAAAAAAAA");
  expect(yt.playVideo).toHaveBeenCalled();
  expect(ctx.isPlayingSong).toBe(true);
  expect(screen.getByTestId("youtube-frame")).toBeVisible();
});

test("bài audio: không nạp API YouTube, khung ẩn", async () => {
  await setup([mp3]);
  expect(window.YT.Player).not.toHaveBeenCalled();
  expect(screen.getByTestId("youtube-frame")).not.toBeVisible();
});

test("âm lượng áp vào YouTube theo thang 0–100", async () => {
  localStorage.setItem("audioPlayerState", '{"random":false,"loop":0,"volume":0.3,"previousVolume":1}');
  const { yt } = await setup([yt1]);
  expect(yt.setVolume).toHaveBeenLastCalledWith(30);
  act(() => settings.setVolume(0.5));
  expect(yt.setVolume).toHaveBeenLastCalledWith(50);
});

test("đổi bài YouTube khi đang phát → nạp và phát luôn bài mới", async () => {
  const { yt } = await setup([yt1, yt2]);
  await act(async () => ctx.changeSongIndex(1));
  await flush();
  expect(yt.loadVideoById).toHaveBeenCalledWith("BBBBBBBBBBB");
  expect(ctx.isPlayingSong).toBe(true);
});

test("hết bài YouTube ('ended') → gọi onEnded như audio", async () => {
  const { yt, onEnded } = await setup([yt1, yt2]);
  act(() => yt.fire(0));
  expect(onEnded).toHaveBeenCalledTimes(1);
});

test("lặp một bài: hết bài YouTube thì tua về 0 và phát lại, không gọi onEnded", async () => {
  localStorage.setItem("audioPlayerState", '{"random":false,"loop":1,"volume":1,"previousVolume":1}');
  const { yt, onEnded } = await setup([yt1, yt2]);
  yt.playVideo.mockClear();
  act(() => yt.fire(0));
  await flush();
  expect(onEnded).not.toHaveBeenCalled();
  expect(yt.seekTo).toHaveBeenCalledWith(0, true);
  expect(yt.playVideo).toHaveBeenCalled();
});

test("lặp tất cả với danh sách 1 bài: hết bài thì phát lại từ đầu", async () => {
  localStorage.setItem("audioPlayerState", '{"random":false,"loop":2,"volume":1,"previousVolume":1}');
  const { yt, onEnded } = await setup([yt1]);
  yt.playVideo.mockClear();
  act(() => yt.fire(0));
  await flush();
  expect(onEnded).toHaveBeenCalledTimes(1);
  expect(yt.seekTo).toHaveBeenCalledWith(0, true);
  expect(yt.playVideo).toHaveBeenCalled();
});

test("chuyển từ YouTube sang audio → dừng YouTube, khung ẩn", async () => {
  const { yt } = await setup([yt1, mp3]);
  yt.pauseVideo.mockClear();
  await act(async () => ctx.changeSongIndex(1));
  expect(yt.pauseVideo).toHaveBeenCalled();
  expect(screen.getByTestId("youtube-frame")).not.toBeVisible();
});

test("nạp IFrame API lỗi → chọn bài YouTube khác thì nạp lại và phát được", async () => {
  const fakeYT = window.YT;
  delete window.YT;
  const scripts = () => document.querySelectorAll('script[src="https://www.youtube.com/iframe_api"]');
  await setup([yt1, yt2]);
  expect(scripts()).toHaveLength(1);
  await act(async () => scripts()[0].onerror());
  await flush();
  expect(scripts()).toHaveLength(0);
  expect(ctx.player).toBeNull();

  await act(async () => ctx.changeSongIndex(1));
  await flush();
  expect(scripts()).toHaveLength(1); // thử nạp lại
  window.YT = fakeYT;
  await act(async () => window.onYouTubeIframeAPIReady());
  await flush();
  const yt = players[0];
  expect(ctx.player.kind).toBe("youtube");
  expect(yt.cueVideoById).toHaveBeenCalledWith("BBBBBBBBBBB");
  expect(yt.playVideo).toHaveBeenCalled();
  expect(ctx.isPlayingSong).toBe(true);
  scripts().forEach((el) => el.remove());
});

test("có modal khác đang mở (slot không nằm trong modal trên cùng) → khung nổi ở góc, không phủ slot", async () => {
  render(<VideoSlotHost />);
  await setup([yt1]);
  const frame = screen.getByTestId("youtube-frame");
  // jsdom không có layout: giả kích thước slot để slot "vừa".
  const el = document.querySelector("[data-video-slot]");
  el.getBoundingClientRect = () => ({ top: 10, left: 10, width: 300, height: 300, right: 310, bottom: 310 });
  act(() => window.dispatchEvent(new Event("resize")));
  expect(frame.dataset.mode).toBe("slot");

  const backdrop = document.createElement("div");
  backdrop.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Tìm kiếm"></div>';
  await act(async () => {
    document.body.appendChild(backdrop);
    await new Promise((r) => setTimeout(r, 0)); // MutationObserver
  });
  expect(frame.dataset.mode).toBe("float");
  expect(frame.style.right).toBe("16px");

  await act(async () => {
    backdrop.remove();
    await new Promise((r) => setTimeout(r, 0));
  });
  expect(frame.dataset.mode).toBe("slot");
});

describe("useAudioTime", () => {
  function fakeAdapter() {
    const listeners = {};
    const a = {
      kind: "audio",
      t: 0,
      play: jest.fn(() => Promise.resolve()),
      pause: jest.fn(),
      seek: jest.fn(),
      setVolume: jest.fn(),
      getCurrentTime: () => a.t,
      getDuration: () => 200,
      isPaused: () => false,
      on: (ev, fn) => {
        (listeners[ev] ||= new Set()).add(fn);
        return () => listeners[ev].delete(fn);
      },
      emit: (ev) => listeners[ev]?.forEach((fn) => fn()),
    };
    return a;
  }

  function Time() {
    const { current, duration } = useAudioTime();
    return <span data-testid="time">{`${current}/${duration}`}</span>;
  }

  test("cập nhật theo sự kiện 'timeupdate' của bộ phát hiện tại", () => {
    render(
      <PlayMusicProvider>
        <Probe />
        <Time />
      </PlayMusicProvider>
    );
    const a = fakeAdapter();
    act(() => {
      ctx.registerAdapter("audio", a);
      ctx.addSongList([mp3]);
    });
    expect(screen.getByTestId("time")).toHaveTextContent("0/200");
    a.t = 42;
    act(() => a.emit("timeupdate"));
    expect(screen.getByTestId("time")).toHaveTextContent("42/200");
  });
});
