import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";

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

/** Chế độ người dùng đã tự chọn; null = đang theo hệ thống. */
export const getChosenMode = () => {
  const saved = safeGet("appMode");
  return saved === "light" || saved === "dark" ? saved : null;
};

const readMode = () => {
  const saved = getChosenMode();
  if (saved) return saved;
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

  const setTheme = useCallback((name) => setThemeState(normalizeTheme(name)), []);
  // appMode chỉ được lưu khi người dùng tự chọn; chưa chọn thì mỗi lần tải lại theo prefers-color-scheme.
  const setMode = useCallback((m) => {
    const next = m === "dark" ? "dark" : "light";
    safeSet("appMode", next);
    setModeState(next);
  }, []);
  const toggleMode = useCallback(() => setMode(mode === "dark" ? "light" : "dark"), [mode, setMode]);

  useLayoutEffect(() => {
    applyClasses(theme, mode);
    safeSet("appTheme", theme);
  }, [theme, mode]);

  const value = useMemo(
    () => ({ theme, setTheme, mode, setMode, toggleMode }),
    [theme, setTheme, mode, setMode, toggleMode]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
};
