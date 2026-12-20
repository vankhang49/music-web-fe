import { useState, useLayoutEffect } from "react";

export const BREAKPOINTS = [480, 640, 768, 1024, 1280, 1536];

// Giống useResponsive của lvq: số breakpoint mà chiều rộng đã vượt qua (width > bp), 0..6.
const compute = () => BREAKPOINTS.filter((bp) => window.innerWidth > bp).length;

export function useBreakpoint() {
  const [bp, setBp] = useState(compute);
  useLayoutEffect(() => {
    const on = () => setBp(compute());
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return bp;
}

export function useMediaQuery(query) {
  const get = () => typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);
  useLayoutEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const on = () => setMatches(mql.matches);
    on();
    mql.addEventListener ? mql.addEventListener("change", on) : mql.addListener(on);
    return () => (mql.removeEventListener ? mql.removeEventListener("change", on) : mql.removeListener(on));
  }, [query]);
  return matches;
}
