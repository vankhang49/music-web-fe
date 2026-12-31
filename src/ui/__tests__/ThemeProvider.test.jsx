import React from "react";
import { render, screen, act } from "@testing-library/react";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";

let api;
const Probe = () => {
  api = useTheme();
  return <span data-testid="t">{api.theme}:{api.mode}</span>;
};
const mockMatchMedia = (dark) => {
  window.matchMedia = jest.fn().mockImplementation((q) => ({
    matches: dark && q.includes("dark"), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  }));
};
const html = () => document.documentElement.classList;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  mockMatchMedia(false);
});

test("mặc định theme default, ghi lớp lên <html>", () => {
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(html().contains("default")).toBe(true);
});
test("setTheme('theme_2') đổi lớp, bỏ lớp cũ, lưu appTheme", () => {
  render(<ThemeProvider><Probe /></ThemeProvider>);
  act(() => api.setTheme("theme_2"));
  expect(html().contains("theme_2")).toBe(true);
  expect(html().contains("default")).toBe(false);
  expect(localStorage.getItem("appTheme")).toBe("theme_2");
});
test("appTheme lạ ('xyz') → về default", () => {
  localStorage.setItem("appTheme", "xyz");
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(screen.getByTestId("t").textContent).toBe("default:light");
  expect(html().contains("xyz")).toBe(false);
});
test("appMode rỗng + prefers-color-scheme dark → mode dark, <html> có lớp dark", () => {
  mockMatchMedia(true);
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(api.mode).toBe("dark");
  expect(html().contains("dark")).toBe(true);
});
test("toggleMode lưu appMode='light' và bỏ lớp dark", () => {
  mockMatchMedia(true);
  render(<ThemeProvider><Probe /></ThemeProvider>);
  act(() => api.toggleMode());
  expect(localStorage.getItem("appMode")).toBe("light");
  expect(html().contains("dark")).toBe(false);
});
test("giữ nguyên lớp lạ trên <html>", () => {
  document.documentElement.classList.add("keepme");
  render(<ThemeProvider><Probe /></ThemeProvider>);
  act(() => api.setTheme("theme_1"));
  expect(html().contains("keepme")).toBe(true);
});
test("lần đầu (chưa có appMode) không ghi appMode, để sau này vẫn theo hệ điều hành", () => {
  mockMatchMedia(true);
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(localStorage.getItem("appMode")).toBeNull();
});
test("chưa lưu appMode: lần sau theo prefers-color-scheme mới", () => {
  mockMatchMedia(true);
  const first = render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(api.mode).toBe("dark");
  first.unmount();
  mockMatchMedia(false);
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(api.mode).toBe("light");
});
test("setMode('dark') lưu appMode='dark' và lần sau dùng giá trị đã lưu", () => {
  const first = render(<ThemeProvider><Probe /></ThemeProvider>);
  act(() => api.setMode("dark"));
  expect(localStorage.getItem("appMode")).toBe("dark");
  first.unmount();
  render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(api.mode).toBe("dark");
});
