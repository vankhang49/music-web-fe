/**
 * Phát bài `index` của danh sách `songs`; play là giá trị usePlayMusic().
 * Đang phát từ chính danh sách này thì giữ hàng đợi (có thể đã chèn thêm bài) và tìm bài theo vị trí mới.
 */
export const playFromList = ({playSongList, isPlayingFrom, addSongList, changeSongIndex}, songs, index) => {
    const queued = isPlayingFrom(songs) ? playSongList.indexOf(songs[index]) : -1;
    if (queued >= 0) {
        changeSongIndex(queued);
        return;
    }
    addSongList(songs);
    changeSongIndex(index);
};
