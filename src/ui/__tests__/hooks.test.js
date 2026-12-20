import { renderHook, act } from "@testing-library/react";
import { useBreakpoint } from "../hooks/useBreakpoint";

const at = (w) => {
  window.innerWidth = w;
  return renderHook(() => useBreakpoint()).result.current;
};

test("useBreakpoint với innerWidth 800 trả 3", () => expect(at(800)).toBe(3));
test("useBreakpoint 1300 trả 5", () => expect(at(1300)).toBe(5));
test("useBreakpoint 400 trả 0", () => expect(at(400)).toBe(0));
test("useBreakpoint đổi khi resize", () => {
  window.innerWidth = 400;
  const { result } = renderHook(() => useBreakpoint());
  act(() => { window.innerWidth = 2000; window.dispatchEvent(new Event("resize")); });
  expect(result.current).toBe(6);
});
