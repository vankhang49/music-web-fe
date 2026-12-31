const SRC = "https://www.youtube.com/iframe_api";

let loadYouTubeApi;
beforeEach(() => {
  jest.resetModules();
  ({ loadYouTubeApi } = require("../loadYouTubeApi"));
  document.head.innerHTML = "";
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
});

test("chèn script iframe_api đúng một lần, resolve khi API gọi onYouTubeIframeAPIReady", async () => {
  const a = loadYouTubeApi();
  const b = loadYouTubeApi();
  expect(document.querySelectorAll(`script[src="${SRC}"]`)).toHaveLength(1);
  window.YT = { Player: function Player() {} };
  window.onYouTubeIframeAPIReady();
  await expect(a).resolves.toBe(window.YT);
  await expect(b).resolves.toBe(window.YT);
});

test("đã có window.YT.Player thì resolve ngay, không chèn script", async () => {
  window.YT = { Player: function Player() {} };
  await expect(loadYouTubeApi()).resolves.toBe(window.YT);
  expect(document.querySelector(`script[src="${SRC}"]`)).toBeNull();
});

test("script lỗi → reject, lần gọi sau thử lại", async () => {
  const p = loadYouTubeApi();
  document.querySelector(`script[src="${SRC}"]`).onerror();
  await expect(p).rejects.toThrow();
  loadYouTubeApi();
  expect(document.querySelectorAll(`script[src="${SRC}"]`)).toHaveLength(1);
});
