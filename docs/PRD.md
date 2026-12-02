# PRD – Event Hub

Event Hub is a small web app where a club or class can publish events and let people sign up.

## Users

- **Organizer** – creates events.
- **Attendee** – browses events and signs up.

## User stories

| ID    | Priority | Story | Status | Pair |
|-------|----------|-------|--------|------|
| US-01 | Must     | As an organizer, I want to create an event and see the list of events, so that people know what is coming up. | Done (Lab 02) | – |
| US-02 | Must     | As an attendee, I want to search events by title, so that I can quickly find the event I care about. | In progress (Lab 03) | Pair 1 |
| US-03 | Must     | As an attendee, I want to sign up for an event with my name and email, so that the organizer knows I am coming. | In progress (Lab 03) | Pair 2 |
| US-04 | Should   | As an organizer, I want to edit or delete an event, so that I can fix mistakes. | Todo | – |
| US-05 | Could    | As an organizer, I want to export the attendee list as CSV, so that I can print it. | Todo | – |

## Acceptance criteria

### US-01 – Create and list events
- AC1: Given the form is filled with title, location and date, when I click "Create event", then the new event appears in the list.
- AC2: Given the title is empty, when I submit, then the event is not created and I see an error.
- AC3: Events are listed soonest first.

### US-02 – Search events by title
- AC1: Given 3 events, when I type "AI" in the search box, then only events whose title contains "AI" are shown (case-insensitive).
- AC2: Given no event matches, when I search, then I see "No events found".
- AC3: Given the search box is empty, then all events are shown.

### US-03 – Sign up for an event
- AC1: Given an event, when I enter my name and a valid email and click "Sign up", then the attendee count of that event increases by 1.
- AC2: Given I enter an invalid email or an empty name, when I click "Sign up", then I see an error and nothing is saved.
- AC3: Given I already signed up with the same email, when I sign up again for the same event, then I see "You are already signed up".

### US-04 – Edit or delete an event
- AC1: An organizer can change title, location, date and description.
- AC2: Deleting an event asks for confirmation first.

### US-05 – Export attendees
- AC1: A "Download CSV" button on an event downloads `name,email,signedUpAt` rows.

## Out of scope (for now)
- Login / accounts
- Payments
- Email notifications
