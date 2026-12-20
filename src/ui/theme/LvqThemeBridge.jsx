// Cầu nối tạm: giữ provider của lvq đồng bộ với ThemeProvider riêng. XOÁ Ở TASK 13.
import { useEffect } from "react";
import { useTheme as useLvqTheme } from "lvq";
import { useTheme } from "./ThemeProvider";

export const LvqThemeBridge = ({ children }) => {
  const { theme, setTheme, resync } = useTheme();
  const { theme: lvqTheme, setTheme: setLvqTheme } = useLvqTheme();

  // theme riêng đổi -> đẩy sang lvq
  useEffect(() => {
    if (lvqTheme !== theme) setLvqTheme(theme);
    resync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  // lvq đổi (vd ThemeSwitcher cũ) -> nhận về theme riêng
  useEffect(() => {
    if (lvqTheme !== theme) setTheme(lvqTheme);
    resync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lvqTheme]);

  return children;
};
