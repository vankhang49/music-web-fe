import { matchPath } from "react-router-dom";

/** Mục điều hướng có đang ứng với đường dẫn hiện tại không (theo item.match hoặc item.link). */
export function isNavActive(item, pathname) {
  const paths = item.match || [item.link];
  return paths.some((p) => matchPath({ path: p, end: p === "/" }, pathname) !== null);
}
