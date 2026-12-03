import { FormEvent, useState } from "react";
import { createEvent } from "../api";

const EMPTY = { title: "", description: "", location: "", startsAt: "" };

export function EventForm({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await createEvent({ ...form, startsAt: new Date(form.startsAt).toISOString() });
      setForm(EMPTY);
      setError(null);
      onCreated();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>New event</h2>
      <label>
        Title
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      </label>
      <label>
        Location
        <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
      </label>
      <label>
        Starts at
        <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
      </label>
      <label>
        Description
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit">Create event</button>
    </form>
  );
}
