import {CommentBody, CommentForm, moreLinkClass} from "./CommentParts";

export function ReplyComponent(
    {
        comment,
        userId,
        handleOpenReplyBox,
        onSubmitReply,
        registerReply,
        handleSubmitReply,
        isReply,
        commentId,
        handleLikeComment,
        handleDislikeComment,
        handleHahaComment,
        handleWowComment,
        handleHeartComment,
        handleLoadMoreReplies,
        repliesSize,
        commentIndex,
        timeAgo,
        userHasEmotion,
        handleRemoveEmotionComment
    }
) {
    const handlers = {
        handleLikeComment,
        handleDislikeComment,
        handleHahaComment,
        handleWowComment,
        handleHeartComment,
        handleRemoveEmotionComment,
        handleOpenReplyBox,
    };
    const remainingReplies = comment.replies?.totalElements - comment.replies?.numberOfElements;

    return (
        <div className="reply-element">
            <CommentBody reply comment={comment} userEmotion={userHasEmotion(comment)} timeAgo={timeAgo} handlers={handlers}/>

            {comment.replies?.content && comment.replies?.content.length > 0 && (
                <div className="ml-5 mt-3 flex flex-col gap-3">
                    {comment.replies?.content.map(reply => (
                        <ReplyComponent
                            key={reply.commentId}
                            comment={reply}
                            userId={userId}
                            handleOpenReplyBox={handleOpenReplyBox}
                            onSubmitReply={onSubmitReply}
                            registerReply={registerReply}
                            handleSubmitReply={handleSubmitReply}
                            isReply={isReply}
                            commentId={commentId}
                            handleLikeComment={handleLikeComment}
                            handleDislikeComment={handleDislikeComment}
                            handleHahaComment={handleHahaComment}
                            handleWowComment={handleWowComment}
                            handleHeartComment={handleHeartComment}
                            handleLoadMoreReplies={handleLoadMoreReplies}
                            repliesSize={reply.replies?.size || 0}
                            commentIndex={commentIndex}
                            timeAgo={timeAgo}
                            userHasEmotion={userHasEmotion}
                            handleRemoveEmotionComment={handleRemoveEmotionComment}
                        />
                    ))}
                </div>
            )}

            {comment.replies?.numberOfElements === 5 && remainingReplies > 0 && (
                <button type="button" className={`${moreLinkClass} ml-10 mt-2`}
                        onClick={() => handleLoadMoreReplies(commentIndex, comment.commentId, repliesSize)}>
                    Xem thêm {remainingReplies < 5 ? remainingReplies : 5} phản hồi nữa...
                </button>
            )}

            {isReply && comment.commentId === commentId &&
                <CommentForm compact userId={userId}
                             onSubmit={handleSubmitReply(onSubmitReply)}
                             field={registerReply('replyContent', {required: "Không được để trống!"})}
                             hidden={<input type="hidden" {...registerReply('parentComment')} value={JSON.stringify(comment)}/>}
                />
            }
        </div>
    );
}
