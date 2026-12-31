import React from "react";
import "@testing-library/jest-dom";
import { render } from "@testing-library/react";
import { VideoSlot, useVideoSlotTarget } from "../music/VideoSlot";

let target;
function Probe() {
  target = useVideoSlotTarget();
  return null;
}

test("mount VideoSlot → useVideoSlotTarget trả đúng phần tử; unmount → null", () => {
  const { rerender, container } = render(
    <>
      <Probe />
      <VideoSlot className="slot-a" />
    </>
  );
  expect(target).toBe(container.querySelector(".slot-a"));
  rerender(<Probe />);
  expect(target).toBeNull();
});

test("hai slot: slot mount sau được chọn; gỡ nó thì về slot trước; hiện nội dung con (ảnh bìa)", () => {
  const { rerender, container } = render(
    <>
      <Probe />
      <VideoSlot className="slot-a"><span>bìa</span></VideoSlot>
    </>
  );
  rerender(
    <>
      <Probe />
      <VideoSlot className="slot-a"><span>bìa</span></VideoSlot>
      <VideoSlot className="slot-b" />
    </>
  );
  expect(target).toBe(container.querySelector(".slot-b"));
  rerender(
    <>
      <Probe />
      <VideoSlot className="slot-a"><span>bìa</span></VideoSlot>
    </>
  );
  expect(target).toBe(container.querySelector(".slot-a"));
  expect(container.querySelector(".slot-a")).toHaveTextContent("bìa");
});
