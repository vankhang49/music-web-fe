export const YOUTUBE_API_SRC = "https://www.youtube.com/iframe_api";

let pending = null;

/**
 * Nạp YouTube IFrame API (thẻ script chính thức) đúng một lần.
 * Resolve window.YT khi API gọi window.onYouTubeIframeAPIReady, hoặc ngay nếu YT.Player đã có.
 * Script lỗi thì reject và lần gọi sau thử lại.
 */
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previous === "function") previous();
      resolve(window.YT);
    };
    if (document.querySelector(`script[src="${YOUTUBE_API_SRC}"]`)) return;
    const script = document.createElement("script");
    script.src = YOUTUBE_API_SRC;
    script.async = true;
    script.onerror = () => {
      script.remove();
      pending = null;
      reject(new Error("Không tải được YouTube IFrame API"));
    };
    document.head.appendChild(script);
  });
  return pending;
}
