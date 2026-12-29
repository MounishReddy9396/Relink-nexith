# Project memory

## Product intent & audience

- RELINK ("Smart Community Resource Rescue Network") — a demo-friendly community donation-matching web app.
- Three user roles: Donors (individuals giving items), Receivers (NGOs/schools requesting items), Volunteers (delivery tracking implied).
- Core flow: donate → request → match multiple donations to one request → deliver → impact stats.
- Emphasis on easy live demo: a prominent Role Switcher at the very top toggles between Donor, Receiver, and Volunteer.

## Brand personality & voice

- Green-themed, community/rescue-oriented tone; clean and approachable.
- Communicates live data status to users ("Live · Firebase connected" badge, offline warning fallback).

## Visual design & UX direction

- Green color scheme, clean layout.
- Top-level Role Switcher as the primary navigation control, plus 4 tabs: Donor, Receiver, Delivery Tracker, Impact Dashboard.
- Donor Tab: donation form (Category: Food/Clothes/Education, Item Name, Quantity, Condition, Location) with live list of all donations below.
- Receiver Tab: request form (Category, Item Name, Quantity Needed, Urgency High/Medium/Low, Location, Organisation name); each request shows unclaimed same-category donations; multi-select + "Claim / Match" fills a request from multiple donors.
- Delivery Tracker: matched items with a progress meter and status buttons Matched → Collected → Delivered.
- Impact Dashboard: three big summary boxes (delivered Food, Clothes, Education totals) plus a recent-deliveries list.

## Decisions, constraints & rationale

- Data layer: Firebase Firestore, project `relink123`, using user-provided config; real-time sync via `onSnapshot` listeners.
- Collections in use: `donations`, `requests`, `matches`.
- Firestore security rules must allow read/write on those collections; open rules acceptable for demo purposes. Note: the Firebase apiKey was shared in conversation; treat credentials/config as user-supplied values, not secrets to restate.
- Status flow enforced: Matched → Collected → Delivered; only "Delivered" counts toward impact totals.
- Receiver matching allows combining multiple donations into a single request.
- Uses firebase npm package (installed by request); Vite + React with TypeScript.

## Open questions & assumptions

- Volunteer role currently has no dedicated UI beyond the Delivery Tracker; may need volunteer-specific features later.
- No authentication implemented — anyone can read/write Firestore under open demo rules.
- Assumed categories are fixed to Food, Clothes, Education; extensibility unverified.
- Offline handling: UI shows a warning badge but there is no queue/retry for failed writes.