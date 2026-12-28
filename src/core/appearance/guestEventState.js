/** Trạng thái gói sự kiện của khách, lưu theo gói trong localStorage (người đăng nhập thì BE giữ). */
const keyOf = (eventId) => `eventState:${eventId}`;
const EMPTY = {disabled: false, popupDate: null, songDate: null};

export function get(eventId) {
    try {
        return {...EMPTY, ...JSON.parse(window.localStorage.getItem(keyOf(eventId)))};
    } catch (e) {
        return {...EMPTY};
    }
}

export function set(eventId, patch) {
    try {
        window.localStorage.setItem(keyOf(eventId), JSON.stringify({...get(eventId), ...patch}));
    } catch (e) {
        /* localStorage bị chặn: không nhớ được, bỏ qua */
    }
}
