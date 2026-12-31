// Tiểu sử và lời bài hát được lưu dạng HTML (mỗi dòng một <p>, như trình soạn thảo cũ),
// còn ô nhập trong trang quản trị là văn bản thuần. Hai hàm này chuyển qua lại.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Văn bản thuần → HTML: escape ký tự đặc biệt, mỗi dòng một <p>, dòng trống là <p><br></p>. */
export function textToHtml(text) {
  if (text === null || text === undefined || text === "") return "";
  return String(text)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => (line === "" ? "<p><br></p>" : `<p>${line.replace(/[&<>"']/g, (c) => ESC[c])}</p>`))
    .join("");
}

/** HTML → văn bản thuần. Không chèn HTML vào DOM thật (DOMParser tạo tài liệu rời, không chạy script). */
export function htmlToText(html) {
  if (!html) return "";
  const marked = String(html)
    .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n");
  const doc = new DOMParser().parseFromString(marked, "text/html");
  return (doc.body.textContent || "").replace(/\n$/, "");
}
