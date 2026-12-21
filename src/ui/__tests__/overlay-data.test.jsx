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

describe("Modal lồng nhau", () => {
  test("một lần Esc chỉ gọi onClose của modal trên cùng", () => {
    const a = jest.fn(), b = jest.fn();
    render(<><Modal open onClose={a}>A</Modal><Modal open onClose={b}>B</Modal></>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
  });

  test("đóng A trước B vẫn giữ hidden, đóng B mới trả lại", () => {
    document.body.style.overflow = "auto";
    const el = (a, b) => <><Modal open={a} onClose={() => {}}>A</Modal><Modal open={b} onClose={() => {}}>B</Modal></>;
    const { rerender } = render(el(true, true));
    rerender(el(false, true));
    expect(document.body.style.overflow).toBe("hidden");
    rerender(el(false, false));
    expect(document.body.style.overflow).toBe("auto");
  });

  test("unmount khi đang mở trả lại overflow", () => {
    document.body.style.overflow = "auto";
    const { unmount } = render(<Modal open onClose={() => {}}>x</Modal>);
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("auto");
  });

  test("nút đóng gọi onClose không đối số", () => {
    const onClose = jest.fn();
    render(<Modal open title="T" onClose={onClose}>x</Modal>);
    fireEvent.click(screen.getByLabelText("Đóng"));
    expect(onClose).toHaveBeenCalledWith();
  });
});

describe("Modal focus", () => {
  const tab = (shift = false) => fireEvent.keyDown(document.activeElement || document.body, { key: "Tab", shiftKey: shift });

  test("mở modal: focus vào phần tử focus được đầu tiên của nội dung", () => {
    render(<Modal open title="T" onClose={() => {}}><input aria-label="ô 1" /><button>Lưu</button></Modal>);
    expect(document.activeElement).toBe(screen.getByLabelText("ô 1"));
  });

  test("không có phần tử focus được: focus vào chính dialog", () => {
    render(<Modal open onClose={() => {}}>chữ</Modal>);
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
  });

  test("Tab ở phần tử cuối quay về đầu, Shift+Tab ở đầu sang cuối", () => {
    render(<Modal open title="T" onClose={() => {}}><input aria-label="ô 1" /><button>Lưu</button></Modal>);
    const close = screen.getByLabelText("Đóng");
    const save = screen.getByText("Lưu");
    save.focus();
    tab();
    expect(document.activeElement).toBe(close);
    tab(true);
    expect(document.activeElement).toBe(save);
  });

  test("focus lọt ra ngoài thì Tab kéo về trong modal", () => {
    render(<><button>ngoài</button><Modal open onClose={() => {}}><button>trong</button></Modal></>);
    screen.getByText("ngoài").focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText("trong"));
  });

  test("modal lồng nhau: Tab chỉ xoay vòng trong modal trên cùng", () => {
    render(<><Modal open onClose={() => {}}><button>A1</button></Modal><Modal open onClose={() => {}}><button>B1</button><button>B2</button></Modal></>);
    screen.getByText("B2").focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText("B1"));
    tab(true);
    expect(document.activeElement).toBe(screen.getByText("B2"));
  });

  test("đóng modal trả focus về phần tử đã mở nó", () => {
    const El = ({ open }) => <><button>mở</button><Modal open={open} onClose={() => {}}><button>trong</button></Modal></>;
    const { rerender } = render(<El open={false} />);
    const opener = screen.getByText("mở");
    opener.focus();
    rerender(<El open />);
    expect(document.activeElement).toBe(screen.getByText("trong"));
    rerender(<El open={false} />);
    expect(document.activeElement).toBe(opener);
  });

  test("phần tử con tự autoFocus thì giữ nguyên", () => {
    render(<Modal open title="T" onClose={() => {}}><button>a</button><input aria-label="tìm" autoFocus /></Modal>);
    expect(document.activeElement).toBe(screen.getByLabelText("tìm"));
  });
});
