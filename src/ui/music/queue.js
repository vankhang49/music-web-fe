// Chọn chỉ số bài kế tiếp trong danh sách phát. Hàm thuần, không vòng lặp, nên không thể treo.

/** Chỉ số ngẫu nhiên khác `current`. Danh sách <= 1 bài thì trả về `current`. */
export function randomIndex(length, current, rng = Math.random) {
  if (length <= 1) return current;
  // Chọn trong (length - 1) vị trí còn lại rồi bỏ qua vị trí hiện tại.
  const r = Math.min(length - 2, Math.floor(rng() * (length - 1)));
  return r >= current ? r + 1 : r;
}

/** Bài sau: ngẫu nhiên hoặc tuần tự (vòng về 0). Danh sách rỗng thì giữ nguyên. */
export function nextIndex({ length, current, random, rng }) {
  if (length <= 0) return current;
  if (random) return randomIndex(length, current, rng);
  return (current + 1) % length;
}

/** Bài trước (vòng về cuối). Danh sách rỗng thì giữ nguyên. */
export function prevIndex(length, current) {
  if (length <= 0) return current;
  return (current - 1 + length) % length;
}
