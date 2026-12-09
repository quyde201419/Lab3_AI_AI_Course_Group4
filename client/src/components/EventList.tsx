import { useState } from "react";
import { EventItem, canEditEvent, deleteEvent } from "../api";
import { EditEventForm } from "./EditEventForm";
import { SignUpForm } from "./SignUpForm";

function EventCard({ ev, onChanged }: { ev: EventItem; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // US-04 AC3: ask first, then delete
  async function remove() {
    if (!window.confirm(`Delete "${ev.title}"? Its sign-ups will be removed too.`)) return;
    try {
      await deleteEvent(ev.id);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <li className="card">
      {/* Title stays visible while editing, so the user sees which event they are changing. */}
      <strong>{ev.title}</strong>
      {editing ? (
        <EditEventForm
          event={ev}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            onChanged();
          }}
        />
      ) : (
        <>
          <div>
            {new Date(ev.startsAt).toLocaleString()} · {ev.location}
          </div>
          {ev.description && <p>{ev.description}</p>}
          {/* F1: only the browser that created the event holds its edit token. Hiding the buttons
              is just UX; the server rejects edits and deletes without the token (403). */}
          {canEditEvent(ev.id) && (
            <div className="actions">
              <button type="button" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button type="button" onClick={remove}>
                Delete
              </button>
            </div>
          )}
        </>
      )}
      {error && <p className="error">{error}</p>}
      <div className="going">{ev.attendeeCount} going</div>
      <SignUpForm eventId={ev.id} onSignedUp={onChanged} />
    </li>
  );
}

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
        <EventCard key={ev.id} ev={ev} onChanged={onChanged} />
      ))}
    </ul>
  );
}
