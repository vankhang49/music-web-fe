import {useEffect, useRef, useState} from "react";
import "./commentBox.css";
import * as commentService from "../../core/services/CommentService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {useForm} from "react-hook-form";
import {ReplyComponent} from "./ReplyComponent";
import {CommentBody, CommentForm, moreLinkClass} from "./CommentParts";
import {over} from 'stompjs';
import {Stomp} from "@stomp/stompjs";
import SockJS from 'sockjs-client';
import {usePopUp} from "../../core/contexts/PopUpContext";
import {useAuth} from "../../core/contexts/AuthContext";

const BASE_URL = process.env.REACT_APP_API_URL;

// Khách hoặc đang tải thông tin đăng nhập: báo cần đăng nhập thay vì "thất bại".
const failMessage = (error, fallback) => (error?.code === commentService.LOGIN_REQUIRED ? error.message : fallback);

/** Bình luận của bài đang phát (tab "Bình luận" trong màn Đang phát). */
export function CommentBox() {
    const {
        playSongList,
        songIndexList,
    } = usePlayMusic();
    const {user} = useAuth();
    const userId = user?.userId || 0;
    const showToast = usePopUp();
    const [numberElement, setNumberElement] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [size, setSize] = useState(10);
    const [comments, setComments] = useState([]);
    const {register: registerComment, handleSubmit: handleSubmitComment, reset: resetComment} = useForm();
    const {register: registerReply, handleSubmit: handleSubmitReply, reset: resetReply} = useForm();
    const [isReply, setIsReply] = useState(false);
    const [commentId, setCommentId] = useState(null);
    const songId = playSongList[songIndexList].songId;
    const urlSocketRef = useRef('');
    const [stompClient, setStompClient] = useState(null);

    useEffect(() => {
        if (songId !== undefined) {
            const fetchData = async () => {
                await getAllCommentBySong(songId, size)
            }
            fetchData();
        }
    }, [size, songId])

    useEffect(() => {

        const socket = new SockJS(`${BASE_URL}/ws`);
        const stompClient = Stomp.over(socket);
        stompClient.connect({}, () => {
            stompClient.subscribe("/topic/comment", async (message) => {
                    console.log("useEffect ở load comment đang hoaạt động")
                    if (songId !== undefined) {
                        const fetchData = async () => {
                            await getAllCommentBySong(songId, size)
                        }
                        fetchData();
                    }
                }
            )
        });
        setStompClient(stompClient);
        return () => {
            if (stompClient) {
                stompClient.disconnect();
            }
        };
    }, [size, songId]);

    useEffect(() => {
        const socket = new SockJS(`${BASE_URL}/ws`);
        const stompClient = Stomp.over(socket);
        stompClient.connect({}, () => {
            stompClient.subscribe("/topic/createComment", async (message) => {
                showToast("Vừa có bình luận mới!", '', '5000');
                console.log(message)
                    if (songId !== undefined) {
                        const fetchData = async () => {
                            await getAllCommentBySong(songId, size)
                        }
                        fetchData();
                    }
                }
            )
        });
        setStompClient(stompClient);
        return () => {
            if (stompClient) {
                stompClient.disconnect();
            }
        };
    }, [size, songId]);

    const getAllCommentBySong = async (songId, size) => {
        const temp = await commentService.getAllCommentsBySongId(songId, size);
        setComments(temp.content)
        setNumberElement(temp.numberOfElements)
        setTotalElements(temp.totalElements)
    }

    const handleOpenReplyBox = (commentId) => {
        setIsReply(true);
        setCommentId(commentId);
    }

    const onSubmitComment = async (data) => {
        const newComment = {
            content: data.content,
            song: playSongList[songIndexList],
        };
        urlSocketRef.current = "/app/sendComment";
        try {
            await commentService.saveComment(newComment);
            const socket = new SockJS(`${BASE_URL}/ws`);
            const stompClient = over(socket);
            stompClient.connect({}, () => {
                stompClient.send(urlSocketRef.current, {}, JSON.stringify(newComment));
                console.log("urlSocket ở create: ", urlSocketRef.current)
            });
            showToast("Đăng tải thành công!", 'success' , '5000');
            await getAllCommentBySong(songId, size);
            resetComment();
        } catch (error) {
            showToast(failMessage(error, "Đăng tải thất bại!"), 'error' , '5000');
        }
        newComment.content = '';
        newComment.song = null;
    };

    // Submit reply
    const onSubmitReply = async (data) => {
        const newReply = {
            content: data.replyContent,
            parentComment: JSON.parse(data.parentComment),
        };
        newReply.parentComment.replies = null;
        urlSocketRef.current = "/app/sendComment";
        try {
            await commentService.saveComment(newReply);
            const socket = new SockJS(`${BASE_URL}/ws`);
            const stompClient = over(socket);
            stompClient.connect({}, () => {
                stompClient.send(urlSocketRef.current, {}, JSON.stringify(newReply));
                console.log("urlSocket ở create: ", urlSocketRef.current)
            });
            showToast("Đăng tải thành công!", 'success' , '5000');
            await getAllCommentBySong(songId, size);
            resetReply();
            setIsReply(false); // Reset trạng thái reply
            setCommentId(null); // Xóa commentId
        } catch (error) {
            showToast(failMessage(error, "Đăng tải thất bại!"), 'error' , '5000');
        }
        newReply.content = '';
        newReply.parentComment = null;
    };

    const handleLikeComment = async (comment) => {
        try {
            const hasLike = comment.likes?.some((like) => like.user.userId === userId);
            if (!hasLike) {
                await commentService.likeComment(comment.commentId);
                await getAllCommentBySong(songId, size);
            }
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const handleDislikeComment = async (comment) => {
        try {
            const hasDislike = comment.dislikes?.some((dislike) => dislike.user.userId === userId);
            if (!hasDislike) {
                await commentService.dislikeComment(comment.commentId);
                await getAllCommentBySong(songId, size);
            }
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const handleHahaComment = async (comment) => {
        try {
            const hasHaha = comment.hahas?.some((haha) => haha.user.userId === userId);
            if (!hasHaha) {
                await commentService.hahaComment(comment.commentId);
                await getAllCommentBySong(songId, size);
            }
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const handleWowComment = async (comment) => {
        try {
            const hasWow = comment.wows?.some((wow) => wow.user.userId === userId);
            if (!hasWow) {
                await commentService.wowComment(comment.commentId);
                await getAllCommentBySong(songId, size);
            }
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const handleHeartComment = async (comment) => {
        try {
            const hasHeart = comment.hearts?.some((heart) => heart.user.userId === userId);
            if (!hasHeart) {
                await commentService.heartComment(comment.commentId);
                await getAllCommentBySong(songId, size);
            }
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const handleRemoveEmotionComment = async (commentId) => {
        try {
            await commentService.removeEmotionComment(commentId);
            await getAllCommentBySong(songId, size);
        } catch (error) {
            showToast(failMessage(error, "Thất bại!"), 'error' , '5000');
        }
    }

    const timeAgo = (dateTimeString) => {
        const now = new Date();
        const commentDate = new Date(dateTimeString);
        const differenceInSeconds = Math.floor((now - commentDate) / 1000);

        const intervals = [
            {label: 'giây', seconds: 1},           // 1 giây
            {label: 'phút', seconds: 60},          // 60 giây
            {label: 'giờ', seconds: 3600},         // 60 phút
            {label: 'ngày', seconds: 86400},       // 24 giờ
            {label: 'tháng', seconds: 2592000},    // 30 ngày
            {label: 'năm', seconds: 31536000}      // 365 ngày
        ];

        for (let i = intervals.length - 1; i >= 0; i--) {
            const interval = intervals[i];
            if (differenceInSeconds >= interval.seconds) {
                const count = Math.floor(differenceInSeconds / interval.seconds);
                return `${count} ${interval.label} trước`;
            }
        }

        return 'Vừa mới';
    };

    const loadMoreComment = () => {
        setSize(size + 10);
    }

    const handleLoadMoreReplies = async (index, commentId, repliesSize) => {
        const newReplies = await commentService.getAllRepliesByParentCommentId(commentId, repliesSize + 5);
        const updatedComments = comments.map((comment, idx) => {
            if (idx === index) {
                return {...comment, replies: newReplies};
            }
            return comment;
        });
        setComments(updatedComments);
    }

    const userHasEmotion = (comment) => {
        const hasLike = comment.likes?.some((like) => like.user.userId === userId);
        const hasDislike = comment.dislikes?.some((dislike) => dislike.user.userId === userId);
        const hasHeart = comment.hearts?.some((heart) => heart.user.userId === userId);
        const hasHaha = comment.hahas?.some((haha) => haha.user.userId === userId);
        const hasWow = comment.wows?.some((wow) => wow.user.userId === userId);

        if (hasLike) {
            return 'like';
        }
        if (hasDislike) {
            return 'dislike';
        }
        if (hasHeart) {
            return 'heart';
        }
        if (hasHaha) {
            return 'haha';
        }
        if (hasWow) {
            return 'wow';
        }

        return '';
    }

    const handlers = {
        handleLikeComment,
        handleDislikeComment,
        handleHahaComment,
        handleWowComment,
        handleHeartComment,
        handleRemoveEmotionComment,
        handleOpenReplyBox,
    };

    const remainingComments = totalElements - numberElement;

    return (
        <div className="flex flex-col">
            <h3 className="m-0 mb-3 text-sm font-bold text-ink">{totalElements} bình luận</h3>
            <div className="flex flex-col gap-4">
                {comments && comments.map((comment, index) => {
                    const remainingReplies = comment.replies?.totalElements - comment.replies?.numberOfElements;
                    return (
                        <div className="comment-element" key={comment.commentId}>
                            <CommentBody comment={comment} userEmotion={userHasEmotion(comment)} timeAgo={timeAgo}
                                         handlers={handlers}/>
                            {comment.replies?.content && comment.replies.content?.length > 0 && (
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
                                            repliesSize={comment.replies?.size || 0}
                                            commentIndex={index}
                                            timeAgo={timeAgo}
                                            userHasEmotion={userHasEmotion}
                                            handleRemoveEmotionComment={handleRemoveEmotionComment}
                                        />
                                    ))}
                                </div>
                            )}
                            {comment.replies?.numberOfElements === 5 && remainingReplies > 0 &&
                                <button type="button" className={`${moreLinkClass} ml-10 mt-2`}
                                        onClick={() => handleLoadMoreReplies(index, comment.commentId, comment.replies?.size)}>
                                    Xem thêm {remainingReplies < 5 ? remainingReplies : 5} phản hồi nữa...
                                </button>
                            }
                            {isReply && comment.commentId === commentId &&
                                <CommentForm compact userId={userId}
                                             onSubmit={handleSubmitReply(onSubmitReply)}
                                             field={registerReply("replyContent", {required: "Không được để trống!"})}
                                             hidden={<input type="hidden" {...registerReply("parentComment")}
                                                            value={JSON.stringify(comment)}/>}
                                />
                            }
                        </div>
                    )
                })}
            </div>
            {numberElement === 10 && remainingComments > 0 &&
                <button type="button" className={`${moreLinkClass} mt-3 self-start`} onClick={loadMoreComment}>
                    Xem thêm {remainingComments <= 10 ? remainingComments : 10} bình luận nữa...
                </button>
            }
            <CommentForm userId={userId}
                         onSubmit={handleSubmitComment(onSubmitComment)}
                         field={registerComment("content", {required: "Không được để trống!"})}
            />
        </div>
    )
}
