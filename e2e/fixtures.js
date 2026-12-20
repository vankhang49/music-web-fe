// Fixture dùng chung cho mọi test E2E:
//  - giả lập backend (mọi request XHR/fetch ra ngoài localhost đều được trả JSON giả),
//    nên chạy test không cần bật server API;
//  - gán sẵn user đăng nhập + theme vào localStorage trước khi trang tải;
//  - thu thập lỗi JS chưa bắt (pageerror) để test có thể kiểm tra.
const base = require("@playwright/test");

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
