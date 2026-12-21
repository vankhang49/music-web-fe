import {Link} from "react-router-dom";
import {CoverImage, Modal} from "../../ui";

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

/** Danh sách thông báo (mở từ chuông ở TopBar). */
export function NotificationBox({openNotification, callOpenNotification, notifications}) {
    const handleCloseNotification = () => {
        callOpenNotification(false);
    }

    return (
        <Modal open={openNotification} onClose={handleCloseNotification} title="Thông báo">
            {notifications && notifications.length > 0 ? (
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {notifications.map((notification, index) => (
                        <li key={notification.notificationId ?? index}>
                            <Link to={"" + notification.path} onClick={handleCloseNotification}
                                  className="flex items-center gap-3 rounded-card px-2 py-2 text-ink no-underline hover:bg-soft">
                                <CoverImage src={notification.urlImage} alt="" className="h-14 w-14 shrink-0 rounded-2xl"/>
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-baseline justify-between gap-2">
                                        <span className="truncate text-sm font-bold">{notification.title}</span>
                                        <span className="shrink-0 text-[11px] text-muted">{timeAgo(notification.createDate)}</span>
                                    </span>
                                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{notification.content}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="m-0 text-sm text-muted">Chưa có thông báo nào.</p>
            )}
        </Modal>
    );
}
