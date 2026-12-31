import {NowPlaying} from "../../ui";
import {LyricsPlay} from "../LyricsPlay/LyricsPlay";
import {PlayQueue} from "../Play-queue/PlayQueue";
import {CommentBox} from "../CommentBox/CommentBox";

/**
 * Màn Đang phát của ứng dụng: NowPlaying với 4 tab
 * Lời bài hát (LyricsPlay) / Tiếp theo (PlayQueue) / Bình luận (CommentBox) / Nghệ sĩ.
 */
export function LyricAndComment({open, onClose, defaultTab = "lyrics", tabRequest}) {
    return (
        <NowPlaying
            open={open}
            onClose={onClose}
            defaultTab={defaultTab}
            tabRequest={tabRequest}
            panels={{
                lyrics: <LyricsPlay/>,
                queue: <PlayQueue/>,
                comments: <CommentBox/>,
            }}
        />
    );
}
