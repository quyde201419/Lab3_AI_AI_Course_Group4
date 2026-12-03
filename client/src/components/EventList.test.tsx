import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EventList } from "./EventList";
import type { EventItem } from "../api";

const noop = () => {};

const event: EventItem = {
  id: 7,
  title: "Intro to AI",
  description: "Kickoff",
  location: "Room A1",
  startsAt: "2026-12-10T09:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
  attendeeCount: 3,
};

describe("EventList", () => {
  it('US-02 AC2: shows "No events found" when a search has no result', () => {
    render(<EventList events={[]} searching onChanged={noop} />);

    expect(screen.getByText("No events found")).toBeInTheDocument();
    expect(screen.queryByText("No events yet.")).not.toBeInTheDocument();
  });

  it('shows "No events yet." when there are no events and no search', () => {
    render(<EventList events={[]} searching={false} onChanged={noop} />);

    expect(screen.getByText("No events yet.")).toBeInTheDocument();
  });

  it("US-03 AC1: shows each event with its attendee count and a sign-up form", () => {
    render(<EventList events={[event]} searching={false} onChanged={noop} />);

    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("Intro to AI");
    expect(item).toHaveTextContent("3 going");
    expect(screen.getByRole("button", { name: "Sign up" })).toBeInTheDocument();
  });
});
