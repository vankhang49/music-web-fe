/** Chữ cái đại diện: chữ đầu của từ đầu và từ cuối, viết hoa (tối đa 2). Không có tên → "?". */
export const initialsOf = (name) => {
  // NFC: tên gõ dạng tổ hợp dấu vẫn giữ nguyên dấu của chữ cái đầu.
  const words = String(name ?? "").normalize("NFC").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const picked = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return picked.map((w) => Array.from(w)[0]).join("").toUpperCase();
};
