# PRD – Event Hub

Event Hub is a small web app where a club or class can publish events and let people sign up.

## Users

- **Organizer** – creates events.
- **Attendee** – browses events and signs up.

## User stories

| ID    | Priority | Story | Status | Pair |
|-------|----------|-------|--------|------|
| US-01 | Must     | As an organizer, I want to create an event and see the list of events, so that people know what is coming up. | Done (Lab 02) | – |
| US-02 | Must     | As an attendee, I want to search events by title, so that I can quickly find the event I care about. | Done (Lab 03) | Pair 1 |
| US-03 | Must     | As an attendee, I want to sign up for an event with my name and email, so that the organizer knows I am coming. | Done (Lab 03) | Pair 2 |
| US-04 | Must     | As an organizer, I want to edit or delete an event, so that I can fix mistakes. | Done (Lab 04, test-first) | – |
| US-05 | Must     | As an organizer, I want to export the attendee list as CSV, so that I can print it. | In progress (Lab 05, Feature 4) | – |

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
- AC1: Given an event, when I change its title, location, date or description and click "Save", then the list shows the new values. (API: `PUT /api/events/:id` → 200 with the updated event.)
- AC2: Given I clear the title, the location or enter an invalid date, when I save, then I see an error and the event is unchanged. (API: 400 `{ errors }`.)
- AC3: Given an event with sign-ups, when I click "Delete" and confirm, then it disappears from the list and its sign-ups are removed too. If I cancel the confirmation, nothing is deleted. (API: `DELETE /api/events/:id` → 204.)
- AC4: Given the event does not exist, when I edit or delete it, then I get "event not found". (API: 404.)

### US-05 – Export attendees
- AC1: Given an event with sign-ups, when I download its attendee list, then I get a CSV file with the header `name,email,signedUpAt` and one row per sign-up, oldest first; `signedUpAt` is an ISO date. Only that event's sign-ups are included. (API: `GET /api/events/:id/attendees.csv` → 200, `Content-Type: text/csv`, downloaded as `event-<id>-attendees.csv`.)
- AC2: Given an event with no sign-ups, the file contains only the header line.
- AC3: Given a name that contains a comma, a double quote or a line break, the row still has exactly 3 columns (the value is quoted, quotes are doubled).
- AC4 (security): Given a name that starts with `=`, `+`, `-` or `@`, the value is prefixed with `'` so a spreadsheet does not run it as a formula (CSV injection).
- AC5: Given the event does not exist, I get "event not found" (404); a non-numeric id gives 400.
- AC6: Each event card has a "Download CSV" link that downloads this file.

## Out of scope (for now)
- Login / accounts
- Payments
- Email notifications
