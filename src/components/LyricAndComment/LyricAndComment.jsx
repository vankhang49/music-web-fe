import {MdOutlinePlaylistAdd} from "react-icons/md";
import {IconButton, NowPlaying} from "../../ui";
import {FavoriteButton} from "../Favorite/FavoriteButton";
import {useAddToPlaylist} from "../SongMenu/SongMenuContext";
import {LyricsPlay} from "../LyricsPlay/LyricsPlay";
import {PlayQueue} from "../Play-queue/PlayQueue";
import {CommentBox} from "../CommentBox/CommentBox";

/**
 * Màn Đang phát của ứng dụng: NowPlaying với 4 tab
 * Lời bài hát (LyricsPlay) / Tiếp theo (PlayQueue) / Bình luận (CommentBox) / Nghệ sĩ.
 */
export function LyricAndComment({open, onClose, defaultTab = "lyrics", tabRequest}) {
    const addToPlaylist = useAddToPlaylist();
    return (
        <NowPlaying
            open={open}
            onClose={onClose}
            defaultTab={defaultTab}
            tabRequest={tabRequest}
            actions={(song) => (
                <>
                    <FavoriteButton item={song} size={44}/>
                    <IconButton label="Thêm vào playlist" size={44} onClick={() => addToPlaylist(song)}>
                        <MdOutlinePlaylistAdd size={24} aria-hidden="true"/>
                    </IconButton>
                </>
            )}
            panels={{
                lyrics: <LyricsPlay/>,
                queue: <PlayQueue/>,
                comments: <CommentBox/>,
            }}
        />
    );
}
