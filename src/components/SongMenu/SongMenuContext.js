import {createContext, useContext} from "react";

// Tách khỏi SongMenuProvider để hàng bài hát không kéo theo cả menu và các service.
export const SongMenuContext = createContext(() => {});

/** (event, song) => mở menu bài hát; dùng cho cả onContextMenu lẫn onClick của nút "...". */
export const useSongMenu = () => useContext(SongMenuContext);

export const AddToPlaylistContext = createContext(() => {});

/** (song) => mở hộp chọn playlist để thêm bài; khách thì được nhắc đăng nhập. */
export const useAddToPlaylist = () => useContext(AddToPlaylistContext);
