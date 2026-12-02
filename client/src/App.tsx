import { useCallback, useEffect, useState } from "react";
import { EventItem, fetchEvents } from "./api";
import { EventForm } from "./components/EventForm";
import { EventList } from "./components/EventList";

export function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchEvents()
      .then((data) => {
        setEvents(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main>
      <h1>Event Hub</h1>
      <EventForm onCreated={load} />
      <h2>Events</h2>
      {error && <p className="error">{error}</p>}
      <EventList events={events} onChanged={load} />
    </main>
  );
}
