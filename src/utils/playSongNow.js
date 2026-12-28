/** Phát ngay một bài vừa lấy được; play là giá trị usePlayMusic() mới nhất. */
export const playSongNow = (play, song) => {
    const {playSongList, songIndexList, addSongList, changeSongIndex, toggleIsPlayingSong, setAlbumPlaylistId} = play;
    // Đúng bài hiện tại (có thể đang tạm dừng): changeSongIndex không phát lại, nên bật phát như SongCard.
    if (playSongList[songIndexList]?.songId === song.songId) {
        toggleIsPlayingSong(true);
    } else {
        addSongList([song]);
        changeSongIndex(0);
        setAlbumPlaylistId(null);
    }
};
