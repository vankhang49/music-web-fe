import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal } from "../overlay/Modal";
import { Table } from "../data/Table";
import { Pagination } from "../data/Pagination";

test("Modal Esc gọi onClose", () => {
  const onClose = jest.fn();
  render(<Modal open onClose={onClose}>nội dung</Modal>);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("Modal bấm nền gọi onClose, bấm nội dung thì không", () => {
  const onClose = jest.fn();
  render(<Modal open onClose={onClose}><button>trong</button></Modal>);
  fireEvent.click(screen.getByText("trong"));
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("modal-backdrop"));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("Modal mở khóa cuộn body, đóng thì trả lại", () => {
  document.body.style.overflow = "auto";
  const { rerender } = render(<Modal open onClose={() => {}}>x</Modal>);
  expect(document.body.style.overflow).toBe("hidden");
  expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
  rerender(<Modal open={false} onClose={() => {}}>x</Modal>);
  expect(document.body.style.overflow).toBe("auto");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("Table data rỗng hiện 'Chưa có dữ liệu'", () => {
  render(<Table columns={[{ key: "a", title: "A" }]} data={[]} rowKey="id" />);
  expect(screen.getByText("Chưa có dữ liệu")).toBeTruthy();
});

test("Table render hàng bằng render/key", () => {
  render(<Table columns={[{ key: "a", title: "A" }, { key: "b", title: "B", render: (r, i) => `#${i}-${r.a}` }]} data={[{ id: 1, a: "x" }]} rowKey="id" />);
  expect(screen.getByText("#0-x")).toBeTruthy();
});

test("Pagination totalPages=1 không render", () => {
  const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
  expect(container.firstChild).toBeNull();
});

test("Pagination bấm số 3 gọi onChange(3)", () => {
  const onChange = jest.fn();
  render(<Pagination page={1} totalPages={10} onChange={onChange} />);
  fireEvent.click(screen.getByText("3"));
  expect(onChange).toHaveBeenCalledWith(3);
});
