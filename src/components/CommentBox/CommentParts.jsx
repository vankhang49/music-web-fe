import {BsArrowReturnRight} from "react-icons/bs";
import {Avatar, Button, cn, Input} from "../../ui";
import like from "../../assets/gif/like.gif";
import love from "../../assets/gif/love.gif";
import haha from "../../assets/gif/haha.gif";
import wow from "../../assets/gif/wow.gif";
import dislike from "../../assets/gif/dislike.gif";

// Thứ tự nút cảm xúc và nhãn khi người dùng đã chọn (giữ màu cũ).
const EMOTIONS = [
    {key: "like", list: "likes", img: like, label: "Đã thích", color: "#17b6d1", handler: "handleLikeComment"},
    {key: "heart", list: "hearts", img: love, label: "Yêu thích", color: "#ec255a", handler: "handleHeartComment"},
    {key: "haha", list: "hahas", img: haha, label: "Haha", color: "#f6b619", handler: "handleHahaComment"},
    {key: "wow", list: "wows", img: wow, label: "Wow", color: "#f6b619", handler: "handleWowComment"},
    {key: "dislike", list: "dislikes", img: dislike, label: "Không thích", color: "#9C96A0", handler: "handleDislikeComment"},
];

const textBtn = "cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-muted hover:text-ink";

/**
 * Một bình luận: ảnh, tên, thời gian, nội dung, nút cảm xúc (rê chuột để chọn), Phản hồi, số cảm xúc.
 * handlers: { handleLikeComment, handleHeartComment, handleHahaComment, handleWowComment,
 *             handleDislikeComment, handleRemoveEmotionComment, handleOpenReplyBox }
 */
export function CommentBody({comment, userEmotion, timeAgo, handlers, reply = false}) {
    const chosen = EMOTIONS.find((e) => e.key === userEmotion);
    return (
        <div className="flex items-start gap-3">
            {reply && <BsArrowReturnRight className="mt-2 shrink-0 text-muted" aria-hidden="true"/>}
            <Avatar size={reply ? 30 : 40} src={comment.user?.avatar} name={comment.user?.fullName} alt="" className="shrink-0"/>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                    <span className={cn("font-bold text-ink", reply ? "text-xs" : "text-sm")}>{comment.user?.fullName}</span>
                    <span className="text-[11px] text-muted">{timeAgo(comment.createdAt)}</span>
                </div>
                <p className={cn("m-0 mt-1 break-words text-ink", reply ? "text-xs" : "text-sm")}>{comment.content}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-4">
                    <div className="select-emotion">
                        {chosen ? (
                            <button type="button" className={textBtn} style={{color: chosen.color}}
                                    onClick={() => handlers.handleRemoveEmotionComment(comment.commentId)}>
                                {chosen.label}
                            </button>
                        ) : (
                            <button type="button" className={textBtn} onClick={() => handlers.handleLikeComment(comment)}>
                                Thích
                            </button>
                        )}
                        <div className="emotion-button gap-1">
                            {EMOTIONS.map((e) => (
                                <button key={e.key} type="button" aria-label={e.label === "Đã thích" ? "Thích" : e.label}
                                        className="cursor-pointer border-0 bg-transparent p-0"
                                        onClick={() => handlers[e.handler](comment)}>
                                    <img src={e.img} alt="" height={18}/>
                                </button>
                            ))}
                        </div>
                    </div>
                    <button type="button" className={textBtn} onClick={() => handlers.handleOpenReplyBox(comment.commentId)}>
                        Phản hồi
                    </button>
                    <div className="flex items-center gap-1">
                        {EMOTIONS.filter((e) => comment[e.list]).map((e) => (
                            <span key={e.key} className="emotion-number inline-flex">
                                <img src={e.img} height={18} alt={e.key}/>
                                <span className="total-emotion">{comment[e.list].length}</span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

/** Ô nhập bình luận / phản hồi dùng chung. */
export function CommentForm({onSubmit, userId, field, hidden, compact = false}) {
    return (
        <form onSubmit={onSubmit} className={cn("flex items-center gap-2", compact ? "mt-2" : "mt-4")}>
            <Input
                placeholder={userId === 0 ? "Đăng nhập để bình luận" : "Nhập gì đó đi"}
                disabled={userId === 0}
                aria-label={compact ? "Phản hồi" : "Bình luận"}
                wrapperClassName={cn("flex-1 bg-soft", compact && "h-10")}
                {...field}
            />
            {hidden}
            <Button type="submit" size="sm" disabled={userId === 0}>Đăng tải</Button>
        </form>
    );
}

export const moreLinkClass = "cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-acc-text hover:underline";
