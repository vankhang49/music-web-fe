import {playSongNow} from "../playSongNow";

const s = (id) => ({songId: id, title: `Bài ${id}`});
const makePlay = (over = {}) => ({
    playSongList: [], songIndexList: 0,
    addSongList: jest.fn(), changeSongIndex: jest.fn(), toggleIsPlayingSong: jest.fn(), setAlbumPlaylistId: jest.fn(),
    ...over,
});

test("không có danh sách đi kèm: hàng đợi chỉ có bài đó", () => {
    const play = makePlay();
    playSongNow(play, s(1));
    expect(play.addSongList).toHaveBeenCalledWith([s(1)]);
    expect(play.changeSongIndex).toHaveBeenCalledWith(0);
});

test("có danh sách đi kèm: bài được bấm phát trước, các bài khác xếp sau, bỏ trùng", () => {
    const play = makePlay();
    playSongNow(play, s(9), [s(1), s(9), s(2)]);
    expect(play.addSongList).toHaveBeenCalledWith([s(9), s(2), s(1)]);
    expect(play.changeSongIndex).toHaveBeenCalledWith(0);
});

test("bài nằm giữa danh sách: các bài phía sau nó đi trước, rồi mới quay lại đầu danh sách", () => {
    const play = makePlay();
    const fresh = {...s(2), title: "Bài 2 (bản mới lấy)"};
    playSongNow(play, fresh, [s(1), s(2), s(3), s(4)]);
    expect(play.addSongList).toHaveBeenCalledWith([fresh, s(3), s(4), s(1)]);
});

test("bài không có trong danh sách: xếp cả danh sách phía sau", () => {
    const play = makePlay();
    playSongNow(play, s(7), [s(1), s(2)]);
    expect(play.addSongList).toHaveBeenCalledWith([s(7), s(1), s(2)]);
});

test("đúng bài đang phát thì chỉ bật phát, không đổi hàng đợi", () => {
    const play = makePlay({playSongList: [s(5)], songIndexList: 0});
    playSongNow(play, s(5), [s(1)]);
    expect(play.toggleIsPlayingSong).toHaveBeenCalledWith(true);
    expect(play.addSongList).not.toHaveBeenCalled();
});

test("trả về đúng mảng đã nạp vào hàng đợi; chỉ bật phát lại thì trả null", () => {
    const play = makePlay();
    const queue = playSongNow(play, s(1), [s(2)]);
    expect(queue).toBe(play.addSongList.mock.calls[0][0]);
    const again = makePlay({playSongList: [s(1)], songIndexList: 0});
    expect(playSongNow(again, s(1))).toBeNull();
});
