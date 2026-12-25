/** Ảnh bìa album; album không có ảnh thì mượn ảnh bìa bài đầu tiên (nếu dữ liệu có danh sách bài). */
export const albumCoverOf = (album) => album?.coverImageUrl || album?.songs?.[0]?.coverImageUrl || undefined;
