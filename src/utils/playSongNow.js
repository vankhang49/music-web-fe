/**
 * Hàng đợi khi phát một bài kèm ngữ cảnh: bài được bấm trước, rồi các bài sau nó trong danh sách,
 * rồi quay lại các bài đứng trước nó; bỏ trùng theo songId.
 */
const queueWith = (song, context) => {
    const list = (Array.isArray(context) ? context : []).filter((s) => s?.songId != null);
    const at = list.findIndex((s) => s.songId === song.songId);
    const rest = at >= 0 ? [...list.slice(at + 1), ...list.slice(0, at)] : list;
    return [song, ...rest.filter((s) => s.songId !== song.songId)];
};

/**
 * Phát ngay một bài vừa lấy được; play là giá trị usePlayMusic() mới nhất.
 * context (tuỳ chọn): các bài cùng ngữ cảnh (vd. bài của nghệ sĩ) để xếp tiếp trong hàng đợi.
 * Trả mảng đã nạp vào hàng đợi; chỉ bật phát lại bài hiện tại thì trả null.
 */
export const playSongNow = (play, song, context) => {
    const {playSongList, songIndexList, addSongList, changeSongIndex, toggleIsPlayingSong, setAlbumPlaylistId} = play;
    // Đúng bài hiện tại (có thể đang tạm dừng): changeSongIndex không phát lại, nên bật phát như SongCard.
    if (playSongList[songIndexList]?.songId === song.songId) {
        toggleIsPlayingSong(true);
        return null;
    }
    const queue = queueWith(song, context);
    addSongList(queue);
    changeSongIndex(0);
    setAlbumPlaylistId(null);
    return queue;
};
