import {act, renderHook, waitFor} from "@testing-library/react";
import {expireCachedLists, useCachedList} from "../cachedList";

afterEach(() => jest.restoreAllMocks());

test("quay lại trang: hiện ngay danh sách cũ, không gọi API", async () => {
    const load = jest.fn(async () => [1, 2]);
    const first = renderHook(() => useCachedList("k", load));
    expect(first.result.current).toEqual([]);
    await waitFor(() => expect(first.result.current).toEqual([1, 2]));
    const list = first.result.current;
    first.unmount();
    const again = renderHook(() => useCachedList("k", load));
    expect(again.result.current).toBe(list);
    expect(load).toHaveBeenCalledTimes(1);
});

test("quá 30 phút hoặc vừa có bài mới: hiện danh sách cũ rồi cập nhật ngầm", async () => {
    let n = 0;
    const load = jest.fn(async () => [(n += 1)]);
    const open = () => renderHook(() => useCachedList("k", load));
    const first = open();
    await waitFor(() => expect(first.result.current).toEqual([1]));
    first.unmount();
    const now = Date.now();
    jest.spyOn(Date, "now").mockReturnValue(now + 31 * 60 * 1000);
    const second = open();
    expect(second.result.current).toEqual([1]);
    await waitFor(() => expect(second.result.current).toEqual([2]));
    act(() => expireCachedLists());
    expect(second.result.current).toEqual([2]);
    second.unmount();
    const third = open();
    await waitFor(() => expect(third.result.current).toEqual([3]));
});

test("lỗi hoặc rỗng không được giữ; đổi key không lẫn danh sách", async () => {
    const load = jest.fn(async () => []);
    const view = renderHook(({k}) => useCachedList(k, load), {initialProps: {k: "a"}});
    await act(async () => {});
    load.mockImplementation(async () => ["b"]);
    view.rerender({k: "b"});
    await waitFor(() => expect(view.result.current).toEqual(["b"]));
    load.mockImplementation(async () => ["a"]);
    view.rerender({k: "a"});
    expect(view.result.current).toEqual([]);
    await waitFor(() => expect(view.result.current).toEqual(["a"]));
});
