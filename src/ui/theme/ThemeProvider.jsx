import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";

export const THEMES = ["default", "theme_1", "theme_2", "theme_3", "theme_4"];

const ThemeContext = createContext(null);

const safeGet = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    return null;
  }
};
const safeSet = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch (e) {
    /* bỏ qua */
  }
};

const normalizeTheme = (name) => (THEMES.includes(name) ? name : "default");

const readMode = () => {
  const saved = safeGet("appMode");
  if (saved === "light" || saved === "dark") return saved;
  const prefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
};

const applyClasses = (theme, mode) => {
  const cl = document.documentElement.classList;
  THEMES.forEach((t) => cl.remove(t));
  cl.remove("dark");
  cl.add(theme);
  if (mode === "dark") cl.add("dark");
};

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => normalizeTheme(safeGet("appTheme")));
  const [mode, setModeState] = useState(readMode);
  // Tăng khi cần áp lại lớp lên <html> (cầu nối lvq, xoá ở Task 13).
  const [tick, setTick] = useState(0);

  const setTheme = useCallback((name) => setThemeState(normalizeTheme(name)), []);
  const setMode = useCallback((m) => setModeState(m === "dark" ? "dark" : "light"), []);
  const toggleMode = useCallback(() => setModeState((m) => (m === "dark" ? "light" : "dark")), []);
  const resync = useCallback(() => setTick((t) => t + 1), []);

  useLayoutEffect(() => {
    applyClasses(theme, mode);
    safeSet("appTheme", theme);
    safeSet("appMode", mode);
  }, [theme, mode, tick]);
  // Effect thường chạy sau effect của provider lvq (con) nên áp lại lớp nếu lvq ghi đè.
  useEffect(() => {
    applyClasses(theme, mode);
    safeSet("appTheme", theme);
  }, [theme, mode, tick]);

  const value = useMemo(
    () => ({ theme, setTheme, mode, setMode, toggleMode, resync }),
    [theme, setTheme, mode, setMode, toggleMode, resync]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
};
