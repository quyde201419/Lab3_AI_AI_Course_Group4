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

// Lab 07 – F1: the server returns an edit token once, when an event is created. This browser
// keeps it in localStorage and sends it with every edit or delete; the server checks it.
const EDIT_TOKENS_KEY = "eventEditTokens";

function readEditTokens(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(EDIT_TOKENS_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeEditTokens(tokens: Record<string, string>) {
  localStorage.setItem(EDIT_TOKENS_KEY, JSON.stringify(tokens));
}

// True when this browser created the event (and so may edit or delete it).
export function canEditEvent(id: number): boolean {
  return Boolean(readEditTokens()[id]);
}

function editTokenHeader(id: number): Record<string, string> {
  const token = readEditTokens()[id];
  return token ? { "X-Edit-Token": token } : {};
}

export async function updateEvent(id: number, input: NewEvent): Promise<EventItem> {
  return handle(
    await fetch(`/api/events/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...editTokenHeader(id) },
      body: JSON.stringify(input),
    }),
  );
}

export async function deleteEvent(id: number): Promise<void> {
  const res = await fetch(`/api/events/${id}`, { method: "DELETE", headers: editTokenHeader(id) });
  // 204 has no body, so do not go through handle()'s res.json() on success.
  if (!res.ok) await handle(res);
  const tokens = readEditTokens();
  delete tokens[id];
  writeEditTokens(tokens);
}

export async function createEvent(input: NewEvent): Promise<EventItem> {
  const { editToken, ...event } = await handle<EventItem & { editToken?: string }>(
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  if (editToken) writeEditTokens({ ...readEditTokens(), [event.id]: editToken });
  return event;
}
