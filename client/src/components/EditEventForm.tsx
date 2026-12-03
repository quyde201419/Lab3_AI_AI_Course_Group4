import { FormEvent, useState } from "react";
import { EventItem, updateEvent } from "../api";

// ISO string -> value for <input type="datetime-local"> in the user's time zone
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// US-04 AC1/AC2
export function EditEventForm({ event, onSaved, onCancel }: { event: EventItem; onSaved: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    title: event.title,
    location: event.location,
    startsAt: toLocalInput(event.startsAt),
    description: event.description,
  });
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const date = new Date(form.startsAt);
    try {
      // Invalid dates are sent as-is so the server's validation message is shown.
      await updateEvent(event.id, { ...form, startsAt: Number.isNaN(date.getTime()) ? form.startsAt : date.toISOString() });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="edit" noValidate>
      <label>
        Title
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </label>
      <label>
        Location
        <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
      </label>
      <label>
        Starts at
        <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
      </label>
      <label>
        Description
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button type="submit">Save</button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
