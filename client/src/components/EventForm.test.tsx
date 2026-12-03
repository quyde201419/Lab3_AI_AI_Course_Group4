import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventForm } from "./EventForm";

// Only the network (fetch) is faked; EventForm and api.ts run for real.
function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function fillAndSubmit(title: string) {
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Lab 2" } });
  fireEvent.change(screen.getByLabelText("Starts at"), { target: { value: "2026-12-20T18:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
}

describe("EventForm (US-01)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("AC1: posts the event, then clears the form and reports success", async () => {
    const fetchMock = mockFetch(201, { id: 1 });
    const onCreated = vi.fn();
    render(<EventForm onCreated={onCreated} />);

    fillAndSubmit("Robotics night");

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/events");
    expect(JSON.parse(init.body)).toMatchObject({ title: "Robotics night", location: "Lab 2" });
    expect(new Date(JSON.parse(init.body).startsAt).toString()).not.toBe("Invalid Date");
    expect(screen.getByLabelText("Title")).toHaveValue("");
  });

  it("AC2: shows the server's validation error and keeps what the user typed", async () => {
    mockFetch(400, { errors: ["title is required"] });
    const onCreated = vi.fn();
    render(<EventForm onCreated={onCreated} />);

    fillAndSubmit("   ");

    expect(await screen.findByText("title is required")).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Location")).toHaveValue("Lab 2");
  });
});
