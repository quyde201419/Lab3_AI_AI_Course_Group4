import { EventItem } from "../api";

export function EventList({ events, searching }: { events: EventItem[]; searching: boolean }) {
  if (events.length === 0) {
    return <p>{searching ? "No events found" : "No events yet."}</p>;
  }

  return (
    <ul className="event-list">
      {events.map((ev) => (
        <li key={ev.id} className="card">
          <strong>{ev.title}</strong>
          <div>
            {new Date(ev.startsAt).toLocaleString()} · {ev.location}
          </div>
          {ev.description && <p>{ev.description}</p>}
        </li>
      ))}
    </ul>
  );
}
