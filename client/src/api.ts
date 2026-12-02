export type EventItem = {
  id: number;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  createdAt: string;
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

export async function createEvent(input: NewEvent): Promise<EventItem> {
  return handle(
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}
