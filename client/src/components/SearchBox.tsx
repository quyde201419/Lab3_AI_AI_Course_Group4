import { useEffect, useState } from "react";

export const SEARCH_DEBOUNCE_MS = 300;

export function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {
  const [text, setText] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <input
      type="search"
      className="search"
      placeholder="Search events by title"
      aria-label="Search events by title"
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
}
