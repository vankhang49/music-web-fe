/** Thứ tự ưu tiên: sự kiện đang áp dụng > lựa chọn cá nhân > mặc định. Khung ảnh đại diện chỉ đến từ sự kiện. */
export function resolveAppearance({personalBackground, event, eventsEnabled}) {
    const eventActive = Boolean(event) && Boolean(eventsEnabled) && !event.disabled;
    return {
        backgroundUrl: (eventActive && event.backgroundUrl) || personalBackground || null,
        frameUrl: (eventActive && event.frameUrl) || null,
        eventActive,
    };
}
