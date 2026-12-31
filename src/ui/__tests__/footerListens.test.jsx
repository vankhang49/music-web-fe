import React from "react";
import { render, act } from "@testing-library/react";
import { usePlayMusic } from "../../core/contexts/PlayMusicContext";
import * as songService from "../../core/services/SongService";
import { PlayMusicFooter } from "../../components/Footer/PlayMusicFooter";

jest.mock("../../core/contexts/PlayMusicContext", () => ({ usePlayMusic: jest.fn() }));
jest.mock("../../core/services/SongService", () => ({ updateListens: jest.fn() }));
jest.mock("../music/MiniPlayer", () => ({ MiniPlayer: () => null }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test("lượt nghe: thời lượng chưa biết (0) thì chưa tính; quá nửa bài mới gửi songId", () => {
  let duration = 0;
  const player = { kind: "audio", getDuration: () => duration, getCurrentTime: () => 0, on: () => () => {} };
  usePlayMusic.mockReturnValue({
    player, registerAdapter: jest.fn(), isPlayingSong: true,
    playSongList: [{ songId: 7, songUrl: "/fake.mp3" }], songIndexList: 0,
    toggleIsPlayingSong: jest.fn(), changeSongIndex: jest.fn(),
  });
  jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  render(<PlayMusicFooter />);
  act(() => jest.advanceTimersByTime(3000));
  expect(songService.updateListens).not.toHaveBeenCalled();
  duration = 10;
  act(() => jest.advanceTimersByTime(1000)); // 4 giây < 5
  expect(songService.updateListens).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(1000));
  expect(songService.updateListens).toHaveBeenCalledTimes(1);
  expect(songService.updateListens).toHaveBeenCalledWith(7);
});
