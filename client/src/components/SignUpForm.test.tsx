import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignUpForm } from "./SignUpForm";

// Only the network (fetch) is faked; SignUpForm and api.ts run for real.
function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function fill(name: string, email: string) {
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
}

describe("SignUpForm (US-03)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("AC3: shows the server's error and does not report success", async () => {
    const fetchMock = mockFetch(409, { errors: ["You are already signed up"] });
    const onSignedUp = vi.fn();
    render(<SignUpForm eventId={5} onSignedUp={onSignedUp} />);

    fill("Lan", "lan@example.com");

    expect(await screen.findByText("You are already signed up")).toBeInTheDocument();
    expect(onSignedUp).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith("/api/events/5/attendees", expect.objectContaining({ method: "POST" }));
  });

  it("AC1: posts name + email, clears the form and reports success", async () => {
    const fetchMock = mockFetch(201, { id: 1 });
    const onSignedUp = vi.fn();
    render(<SignUpForm eventId={8} onSignedUp={onSignedUp} />);

    fill("Minh", "minh@example.com");

    await vi.waitFor(() => expect(onSignedUp).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({ name: "Minh", email: "minh@example.com" });
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });
});
