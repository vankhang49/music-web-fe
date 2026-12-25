import React, { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "../cn";

// Kho cấp module: các slot đang mount, theo thứ tự mount. Slot mount sau cùng là nơi khung YouTube phủ lên.
const slots = [];
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const getTarget = () => slots[slots.length - 1] || null;

/** Phần tử VideoSlot hiển thị gần nhất, hoặc null nếu không có slot nào. */
export function useVideoSlotTarget() {
  return useSyncExternalStore(subscribe, getTarget, () => null);
}

/**
 * Chỗ dành cho video YouTube. Bản thân slot chỉ giữ chỗ (và hiện ảnh bìa truyền qua children);
 * YouTubeFrame đo vị trí slot rồi đặt khung nhúng phủ đúng lên đó khi bài hiện tại là YouTube.
 */
export function VideoSlot({ className, style, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    slots.push(el);
    notify();
    return () => {
      const i = slots.lastIndexOf(el);
      if (i >= 0) slots.splice(i, 1);
      notify();
    };
  }, []);
  return (
    <div ref={ref} data-video-slot="" className={cn("relative", className)} style={style}>
      {children}
    </div>
  );
}
