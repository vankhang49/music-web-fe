import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { Input, SearchInput, Field } from "../index";

function Demo({ onSubmit }) {
  const { register, handleSubmit } = useForm();
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input aria-label="ten" {...register("name")} />
      <button type="submit">gui</button>
    </form>
  );
}

test("Input nhận ref từ react-hook-form và submit được giá trị", async () => {
  const onSubmit = jest.fn();
  render(<Demo onSubmit={onSubmit} />);
  userEvent.type(screen.getByLabelText("ten"), "abc");
  userEvent.click(screen.getByText("gui"));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0]).toEqual({ name: "abc" });
});

test("Field error hiện role=alert với nội dung", () => {
  render(<Field label="Email" htmlFor="e" error="Sai email"><Input id="e" /></Field>);
  expect(screen.getByRole("alert").textContent).toBe("Sai email");
  expect(screen.getByText("Email").tagName).toBe("LABEL");
});

test("Input invalid có aria-invalid=true", () => {
  render(<Input aria-label="x" invalid />);
  expect(screen.getByLabelText("x").getAttribute("aria-invalid")).toBe("true");
});

test("SearchInput có placeholder mặc định", () => {
  render(<SearchInput />);
  expect(screen.getByPlaceholderText("Bài hát, nghệ sĩ, album…")).toBeTruthy();
});

test.each([
  ["ảnh hoặc link", ["text/uri-list", "text/html", "text/plain"], false],
  ["tệp", ["Files"], false],
  ["chữ", ["text/plain", "text/html"], true],
])("SearchInput: kéo thả %s vào ô", (_, types, accepted) => {
  render(<SearchInput />);
  // fireEvent trả false khi hành vi mặc định (dán vào ô) bị chặn.
  expect(fireEvent.drop(screen.getByRole("searchbox"), { dataTransfer: { types } })).toBe(accepted);
});
