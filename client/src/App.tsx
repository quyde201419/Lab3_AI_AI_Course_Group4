import { useCallback, useEffect, useState } from "react";
import { EventItem, fetchEvents } from "./api";
import { EventForm } from "./components/EventForm";
import { EventList } from "./components/EventList";
import { SearchBox } from "./components/SearchBox";

export function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore a response that arrives after a newer search was started.
    let stale = false;
    fetchEvents(search)
      .then((data) => {
        if (stale) return;
        setEvents(data);
        setError(null);
      })
      .catch((e: Error) => {
        if (!stale) setError(e.message);
      });
    return () => {
      stale = true;
    };
  }, [search, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <main>
      <h1>Event Hub</h1>
      <EventForm onCreated={reload} />
      <h2>Events</h2>
      <SearchBox onSearch={setSearch} />
      {error && <p className="error">{error}</p>}
      <EventList events={events} searching={search !== ""} onChanged={reload} />
    </main>
  );
}
