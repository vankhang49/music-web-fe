// songListens từ API là mảng {dateCreate, total} (lượt nghe theo ngày); tổng các `total` là tổng lượt nghe của bài. Chấp nhận cả số.
export const totalListens = (song) => {
    const l = song?.songListens;
    if (Array.isArray(l)) return l.reduce((sum, x) => sum + (Number(x?.total) || 0), 0);
    return Number(l) || 0;
};
