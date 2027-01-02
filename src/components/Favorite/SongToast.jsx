import React from "react";
import {CoverImage} from "../../ui";

/** Nội dung toast về một bài hát hoặc album: tên và việc vừa làm; ảnh bìa đứng ở chỗ biểu tượng. */
export const SongToast = ({song, message}) => (
    <div className="min-w-0">
        <p className="m-0 truncate">{song.title}</p>
        <p className="m-0 text-xs font-semibold text-muted">{message}</p>
    </div>
);

/** Tham số cho toast.success / toast.info. */
export const songToast = (song, message, cover = song.coverImageUrl) => [
    <SongToast song={song} message={message}/>,
    {icon: () => <CoverImage src={cover} alt="" className="h-10 w-10 rounded-[14px]"/>},
];
