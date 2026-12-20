import React from "react";
import { cn } from "../cn";
import { IconButton } from "../primitives/Button";
import { THEMES, useTheme } from "./ThemeProvider";

const META = {
  default: { label: "Hồng", color: "#ff2e93" },
  theme_1: { label: "Xanh điện", color: "#3d5afe" },
  theme_2: { label: "Cam", color: "#ff6a1a" },
  theme_3: { label: "Lục", color: "#14a86b" },
  theme_4: { label: "Tím", color: "#7b4dff" },
};

export const ThemePicker = ({ onPick, className }) => {
  const { theme, setTheme } = useTheme();
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {THEMES.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={theme === name}
          onClick={() => {
            setTheme(name);
            if (onPick) onPick(name);
          }}
          className={cn(
            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
            theme === name ? "border-current font-semibold" : "border-transparent opacity-80"
          )}
        >
          <span className="inline-block h-5 w-5 rounded-full" style={{ backgroundColor: META[name].color }} />
          {META[name].label}
        </button>
      ))}
    </div>
  );
};

export const ModeToggle = ({ className }) => {
  const { mode, toggleMode } = useTheme();
  const label = mode === "dark" ? "Chế độ sáng" : "Chế độ tối";
  return (
    <IconButton label={label} title={label} onClick={toggleMode} size={40} className={className}>
      <span aria-hidden="true">{mode === "dark" ? "☀" : "☾"}</span>
    </IconButton>
  );
};
