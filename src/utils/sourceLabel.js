const LABELS = {YOUTUBE: "YouTube", JAMENDO: "Jamendo"};

/** Nhãn nguồn bài hát trong trang quản trị; bài cũ không có nguồn hiện "—". */
export const sourceLabel = (source) => LABELS[source] || "—";
