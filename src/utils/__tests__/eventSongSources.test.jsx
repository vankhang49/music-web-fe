// Sau khi bài sự kiện được chèn, các nơi phát theo danh sách vẫn nhận ra danh sách của mình.
import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {PlayMusicProvider, usePlayMusic} from "../../core/contexts/PlayMusicContext";
import * as albumService from "../../core/services/AlbumService";
import * as songService from "../../core/services/SongService";
import HomePage from "../../pages/Home/HomePage";
import {Album} from "../../pages/Album/Album";
import {RankedList, usePlayFromList} from "../../components/Chart/ChartParts";
import SongCard from "../../components/SongCard/SongCard";

jest.mock("../../core/services/AlbumService", () => ({
    getAlbumById: jest.fn(), getAllSuggestedAlbums: jest.fn(), getAllNewAlbumsRelease: jest.fn(),
}));
jest.mock("../../core/services/FavoriteService", () => ({addFavoriteAlbum: jest.fn()}));
jest.mock("../../core/services/SongService", () => ({
    getAllSuggestedSongs: jest.fn(), getTop3SongsIn7Days: jest.fn(), getNewSongsRelease: jest.fn(),
}));

const s = (songId, title) => ({songId, title, songUrl: `/${songId}.mp3`, artists: []});
const A = s(1, "Bài A");
const B = s(2, "Bài B");
const EVENT_SONG = s(50, "Bài sự kiện");
const SONGS = [A, B];

let play;
function Probe() {
    play = usePlayMusic();
    return null;
}
const ids = () => play.playSongList.map((x) => x.songId);
const insert = () => act(() => { play.insertNext(EVENT_SONG); });
const wrap = (ui) => render(
    <MemoryRouter initialEntries={["/albums/4"]}>
        <PlayMusicProvider>
            <Probe/>
            <Routes><Route path="/albums/:id" element={ui}/></Routes>
        </PlayMusicProvider>
    </MemoryRouter>
);
const row = (title) => screen.getByRole("button", {name: new RegExp(title)});

test("album: phát → chèn → bấm nút album thì tạm dừng, bài sự kiện còn nguyên", async () => {
    albumService.getAlbumById.mockResolvedValue({albumId: 4, title: "Album thử", songs: SONGS, artists: []});
    wrap(<Album/>);
    const button = await screen.findByRole("button", {name: "Phát album"});
    fireEvent.click(button);
    insert();
    expect(play.isPlayingSong).toBe(true);
    fireEvent.click(button);
    expect(play.isPlayingSong).toBe(false);
    expect(ids()).toEqual([1, 50, 2]);
});

function Chart() {
    const onPlay = usePlayFromList(SONGS);
    return <RankedList songs={SONGS} onPlay={onPlay}/>;
}

test.each([
    ["bảng xếp hạng", <Chart/>],
    ["hàng bài hát", <>{SONGS.map((song, i) => <SongCard key={song.songId} songList={SONGS} song={song} index={i}/>)}</>],
])("%s: sau khi chèn, chọn bài phía sau vẫn phát đúng bài và giữ bài sự kiện", (_, ui) => {
    wrap(ui);
    fireEvent.click(screen.getByText("Bài A"));
    insert();
    fireEvent.click(screen.getByText("Bài B"));
    expect(play.playSongList[play.songIndexList]).toBe(B);
    expect(ids()).toEqual([1, 50, 2]);
});

test("bảng xếp hạng vẫn đánh dấu hàng đang phát sau khi chèn", () => {
    wrap(<Chart/>);
    fireEvent.click(screen.getByText("Bài A"));
    const before = document.body.innerHTML;
    insert();
    expect(document.body.innerHTML).toBe(before);
    act(() => play.changeSongIndex(2));
    act(() => play.changeSongIndex(0));
    expect(document.body.innerHTML).toBe(before);
});

// Banner trang chủ: cú bấm phát gọi playFromList (thiếu import thì test này ném lỗi).
test("banner trang chủ: phát được bài của bảng tuần", async () => {
    songService.getTop3SongsIn7Days.mockResolvedValue(SONGS);
    [songService.getAllSuggestedSongs, songService.getNewSongsRelease,
        albumService.getAllSuggestedAlbums, albumService.getAllNewAlbumsRelease]
        .forEach((fn) => fn.mockResolvedValue([]));
    wrap(<HomePage/>);
    fireEvent.click(await screen.findByRole("button", {name: /^Phát/}));
    expect(play.playSongList[play.songIndexList]).toBe(A);
});
