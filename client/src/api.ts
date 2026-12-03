export type EventItem = {
  id: number;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  createdAt: string;
  attendeeCount: number;
};

export type SignUpInput = {
  name: string;
  email: string;
};

export type NewEvent = {
  title: string;
  description: string;
  location: string;
  startsAt: string;
};

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body.errors) ? body.errors.join(", ") : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function fetchEvents(q = ""): Promise<EventItem[]> {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  return handle(await fetch(`/api/events${query}`));
}

export async function signUp(eventId: number, input: SignUpInput): Promise<void> {
  await handle(
    await fetch(`/api/events/${eventId}/attendees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function updateEvent(id: number, input: NewEvent): Promise<EventItem> {
  return handle(
    await fetch(`/api/events/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function deleteEvent(id: number): Promise<void> {
  const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
  // 204 has no body, so do not go through handle()'s res.json() on success.
  if (!res.ok) await handle(res);
}

export async function createEvent(input: NewEvent): Promise<EventItem> {
  return handle(
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}
