// Fixture dùng chung cho mọi test E2E:
//  - giả lập backend (mọi request XHR/fetch ra ngoài localhost đều được trả JSON giả),
//    nên chạy test không cần bật server API;
//  - gán sẵn user đăng nhập + theme vào localStorage trước khi trang tải;
//  - thu thập lỗi JS chưa bắt (pageerror) để test có thể kiểm tra.
const base = require("@playwright/test");

// YouTube IFrame API giả (trả cho **/iframe_api): không gọi mạng ra ngoài.
// YT.Player thay phần tử gốc bằng <div data-fake-yt>, gọi onStateChange đồng bộ;
// window.__fakeYT.calls ghi lại các lời gọi, window.__fakeYT.fireError(code) giả lập onError.
const FAKE_YT_API = `(function () {
  var calls = [];
  var players = [];
  function Player(el, opts) {
    var self = this;
    var host = typeof el === "string" ? document.getElementById(el) : el;
    var div = document.createElement("div");
    div.setAttribute("data-fake-yt", "");
    div.style.cssText = "width:100%;height:100%;background:#000";
    host.replaceWith(div);
    this.el = div;
    this.opts = opts || {};
    this.state = -1;
    this.videoId = null;
    this.base = 0;
    this.since = 0;
    players.push(this);
    var ev = this.opts.events || {};
    this.set = function (s) {
      if (self.state === 1) self.base += (Date.now() - self.since) / 1000;
      if (s === 1) self.since = Date.now();
      self.state = s;
      div.setAttribute("data-state", String(s));
      if (ev.onStateChange) ev.onStateChange({ data: s, target: self });
    };
    setTimeout(function () { if (ev.onReady) ev.onReady({ target: self }); }, 0);
  }
  var log = function (name, fn) {
    Player.prototype[name] = function () {
      calls.push([name].concat([].slice.call(arguments)));
      return fn.apply(this, arguments);
    };
  };
  log("playVideo", function () { this.set(1); });
  log("pauseVideo", function () { this.set(2); });
  log("loadVideoById", function (id) { this.videoId = id; this.state = -1; this.base = 0; this.set(1); });
  log("cueVideoById", function (id) { this.videoId = id; this.state = -1; this.base = 0; this.set(5); });
  log("seekTo", function (s) { this.base = s; this.since = Date.now(); });
  log("setVolume", function () {});
  log("destroy", function () {});
  Player.prototype.getCurrentTime = function () {
    return this.base + (this.state === 1 ? (Date.now() - this.since) / 1000 : 0);
  };
  Player.prototype.getDuration = function () { return this.videoId ? 180 : 0; };
  Player.prototype.getPlayerState = function () { return this.state; };
  Player.prototype.getIframe = function () { return this.el; };
  window.YT = { Player: Player, PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
  window.__fakeYT = {
    calls: calls,
    players: players,
    fireError: function (code) {
      var p = players[players.length - 1];
      if (p && p.opts.events && p.opts.events.onError) p.opts.events.onError({ data: code, target: p });
    },
  };
  if (typeof window.onYouTubeIframeAPIReady === "function") window.onYouTubeIframeAPIReady();
})();`;

const FAKE_USER = { userId: 1, fullName: "E2E Tester", email: "e2e@example.com", avatar: null, roles: [{ roleId: 1, roleName: "ROLE_ADMIN" }] };

/** Dữ liệu trả về mặc định cho API. Trả về object có cả dạng phân trang lẫn mảng rỗng. */
function defaultApiResponse(url) {
  const u = new URL(url);
  // các endpoint phân trang của dashboard trả { content, totalPages, ... }
  if (/[?&](page|size)=/.test(u.search)) {
    return { content: [], totalPages: 0, totalElements: 0, number: 0, size: 10 };
  }
  return [];
}

const test = base.test.extend({
  /** theme lưu trong localStorage["appTheme"]; đổi bằng test.use({ appTheme: "theme_2" }) */
  appTheme: ["default", { option: true }],
  /** gán user giả; tắt bằng test.use({ loggedIn: false }) */
  loggedIn: [true, { option: true }],
  /** ghi đè phản hồi API: test.use({ apiMock: (url) => ... }) — trả undefined để dùng mặc định */
  apiMock: [null, { option: true }],

  pageErrors: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err));
    await use(errors);
  },

  page: async ({ page, appTheme, loggedIn, apiMock, baseURL }, use) => {
    const appOrigin = new URL(baseURL).origin;

    await page.addInitScript(
      ({ theme, user }) => {
        window.localStorage.setItem("appTheme", theme);
        if (user) window.localStorage.setItem("user", JSON.stringify(user));
        else window.localStorage.removeItem("user");
      },
      { theme: appTheme, user: loggedIn ? FAKE_USER : null }
    );

    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = req.url();
      if (/\/iframe_api(\?|$)/.test(url)) {
        return route.fulfill({ status: 200, contentType: "text/javascript", body: FAKE_YT_API });
      }
      // Không bao giờ ra mạng thật tới YouTube.
      if (/^https?:\/\/([^/]+\.)?(youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com)\//.test(url)) return route.abort();
      // Firebase Auth (mobile tự nạp iframe đăng nhập): cũng không ra mạng thật.
      if (/^https?:\/\/(apis\.google\.com|[^/]+\.firebaseapp\.com|(identitytoolkit|securetoken)\.googleapis\.com)\//.test(url)) return route.abort();
      const sameOrigin = url.startsWith(appOrigin);
      const isApi = ["xhr", "fetch", "eventsource", "websocket"].includes(req.resourceType());
      if (sameOrigin || !isApi) return route.continue();
      const custom = apiMock ? apiMock(url, req) : undefined;
      const body = custom === undefined ? defaultApiResponse(url) : custom;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    });

    await use(page);
  },
});

module.exports = { test, expect: base.expect, FAKE_USER };
