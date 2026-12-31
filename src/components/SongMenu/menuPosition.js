const MARGIN = 8;

const clamp = (value, max) => Math.max(MARGIN, Math.min(value, max));

/** Điểm mở menu: vị trí con trỏ khi bấm chuột phải; bấm nút hoặc mở bằng bàn phím thì ngay dưới phần tử. */
export function anchorOf(event) {
    if (event.type === "contextmenu" && (event.clientX || event.clientY)) {
        return {x: event.clientX, y: event.clientY, top: event.clientY};
    }
    const rect = event.currentTarget.getBoundingClientRect();
    return {x: rect.left, y: rect.bottom + 4, top: rect.top - 4};
}

/** Góc trên trái của menu: tràn phải/dưới thì lật sang phía kia của điểm mở, và luôn nằm trong màn hình. */
export function placeMenu({x, y, top}, menu, viewport) {
    const left = x + menu.width > viewport.width - MARGIN ? x - menu.width : x;
    const topEdge = y + menu.height > viewport.height - MARGIN ? top - menu.height : y;
    return {
        left: clamp(left, viewport.width - menu.width - MARGIN),
        top: clamp(topEdge, viewport.height - menu.height - MARGIN),
    };
}
