import { useState, useRef, useLayoutEffect } from "react";

export function useElementRect() {
  const ref = useRef(null);
  const [rect, setRect] = useState(null);
  useLayoutEffect(() => {
    const update = () => {
      if (ref.current) setRect(ref.current.getBoundingClientRect());
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, []);
  return { ref, rect };
}
