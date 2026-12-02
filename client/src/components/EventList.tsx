import { EventItem } from "../api";
import { SignUpForm } from "./SignUpForm";

export function EventList({
  events,
  searching,
  onChanged,
}: {
  events: EventItem[];
  searching: boolean;
  onChanged: () => void;
}) {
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
          <div className="going">{ev.attendeeCount} going</div>
          <SignUpForm eventId={ev.id} onSignedUp={onChanged} />
        </li>
      ))}
    </ul>
  );
}
