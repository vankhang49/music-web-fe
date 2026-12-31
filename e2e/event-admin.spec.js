// Trang quản trị gói sự kiện. Mọi API đều được giả lập bằng page.route, không ra mạng thật.
const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");

async function mockApi(page, baseURL) {
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, userid",
    "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  };
  const calls = { creates: [], links: [], deletes: [] };
  let events = [];
  await page.route(/\/api\/auth\/admin\/events/, (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const reply = (body) =>
      route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (req.method() === "POST") {
      calls.creates.push(req.postDataJSON());
      events = [{ ...req.postDataJSON(), eventId: 5, songTitle: null }];
      return reply(events[0]);
    }
    if (req.method() === "PUT") {
      calls.links.push({ path, body: req.postDataJSON() });
      return reply({ url: req.postDataJSON().url });
    }
    if (req.method() === "DELETE") {
      calls.deletes.push(path);
      events = [];
      return route.fulfill({ status: 204, headers: cors });
    }
    return reply(events);
  });
  await mockProfile(page, FAKE_USER);
  return calls;
}

test.describe("gói sự kiện (quản trị)", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("mở từ menu, tạo gói, thêm ảnh nền rồi xoá", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard");
    await page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Sự kiện" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Sự kiện" })).toBeVisible();
    await page.getByRole("button", { name: "Thêm mới" }).click();

    await page.getByLabel("Tên gói").fill("Gói thử");
    await page.getByLabel("Ngày bắt đầu").fill("2026-02-01");
    await page.getByLabel("Ngày kết thúc").fill("2026-02-05");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page).toHaveURL(/\/dashboard\/event-update\/5$/);
    expect(calls.creates).toEqual([
      { name: "Gói thử", message: "", startDate: "2026-02-01", endDate: "2026-02-05",
        backgroundUrl: null, frameUrl: null, songId: null, enabled: true },
    ]);

    const background = page.getByRole("region", { name: "Ảnh nền sự kiện" });
    await background.getByLabel("Link ảnh").fill("https://anh.test/nen.png");
    await background.getByRole("button", { name: "Dùng link" }).click();
    await expect(background.getByAltText("Xem trước Ảnh nền sự kiện")).toHaveAttribute("src", "https://anh.test/nen.png");
    expect(calls.links).toEqual([{ path: "/api/auth/admin/events/5/background", body: { url: "https://anh.test/nen.png" } }]);

    await page.getByRole("button", { name: "Về danh sách" }).click();
    await page.getByRole("button", { name: "Xoá Gói thử" }).click();
    expect(calls.deletes).toEqual([]);
    await page.getByRole("dialog").getByRole("button", { name: "Xoá", exact: true }).click();
    await expect(page.getByText("Chưa có gói sự kiện nào")).toBeVisible();
    expect(calls.deletes).toEqual(["/api/auth/admin/events/5"]);
    expect(pageErrors).toEqual([]);
  });
});
