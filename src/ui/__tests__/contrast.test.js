// Kiểm tra độ tương phản WCAG AA của token màu trong tokens.css (đọc thẳng file CSS).
const fs = require("fs");
const path = require("path");

const css = fs.readFileSync(path.join(__dirname, "../theme/tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// { "html": {...}, "html.dark": {...}, "html.default": {...}, "html.dark.default": {...} }
const blocks = {};
for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
  const props = {};
  for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props[d[1]] = d[2].trim();
  for (const sel of m[1].split(",").map((s) => s.trim())) blocks[sel] = { ...(blocks[sel] || {}), ...props };
}

const tokens = (theme, mode) => ({
  ...blocks.html,
  ...(mode === "dark" ? blocks["html.dark"] : {}),
  ...blocks[`html.${theme}`],
  ...(mode === "dark" ? blocks[`html.dark.${theme}`] : {}),
});

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const THEMES = ["default", "theme_1", "theme_2", "theme_3", "theme_4"];
const ACC = { default: "#FF2E93", theme_1: "#3D5AFE", theme_2: "#FF6A1A", theme_3: "#14A86B", theme_4: "#7B4DFF" };

describe.each(["light", "dark"])("chế độ %s", (mode) => {
  test.each(["--bg", "--soft", "--card"])("--muted trên %s ≥ 4.5:1", (bg) => {
    const t = tokens("default", mode);
    expect(ratio(t["--muted"], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(THEMES)("%s: --on-acc trên --acc ≥ 4.5:1, --acc giữ nguyên màu thương hiệu", (theme) => {
    const t = tokens(theme, mode);
    expect(t["--acc"].toUpperCase()).toBe(ACC[theme]);
    expect(ratio(t["--on-acc"], t["--acc"])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(THEMES)("%s: --acc-text trên --bg/--card/--soft ≥ 4.5:1", (theme) => {
    const t = tokens(theme, mode);
    for (const bg of ["--bg", "--card", "--soft"]) expect(ratio(t["--acc-text"], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

test("không có lớp theme vẫn có đủ token (mặc định)", () => {
  for (const mode of ["light", "dark"]) {
    const t = { ...blocks.html, ...(mode === "dark" ? blocks["html.dark"] : {}) };
    expect(ratio(t["--on-acc"], t["--acc"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t["--acc-text"], t["--bg"])).toBeGreaterThanOrEqual(4.5);
  }
});
