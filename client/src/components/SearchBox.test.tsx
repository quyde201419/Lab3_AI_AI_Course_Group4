import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_DEBOUNCE_MS, SearchBox } from "./SearchBox";

describe("SearchBox (US-02)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("calls onSearch once with the trimmed text, only after the debounce delay", () => {
    const onSearch = vi.fn();
    render(<SearchBox onSearch={onSearch} />);
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)); // initial empty search
    onSearch.mockClear();

    const box = screen.getByRole("searchbox", { name: "Search events by title" });
    fireEvent.change(box, { target: { value: "a" } });
    fireEvent.change(box, { target: { value: "ai " } });

    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(onSearch).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("ai");
  });
});
