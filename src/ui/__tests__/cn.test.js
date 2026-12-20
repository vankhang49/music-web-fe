import { cn } from "../cn";

test("cn gộp lớp và để lớp Tailwind sau thắng", () => {
  expect(cn("px-2", false && "x", "px-4")).toBe("px-4");
});
