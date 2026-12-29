# Project memory

## Product intent & audience

- RELINK ("Smart Community Resource Rescue Network") — community donation-matching web app.
- Three user roles: Donors (give items), Receivers (NGOs/schools request items), Volunteers (delivery tracking implied).
- Core flow: donate → request → match multiple donations to one request → deliver → impact stats.
- Role Switcher was removed (2025 update): no "Demo as" bar at top; all four tabs (Donor, Receiver, Delivery Tracker, Impact Dashboard) are always visible to everyone with no role gating. Live connection badge remains next to the RELINK header.

## Brand personality & voice

- Green-themed, community/rescue-oriented tone; clean and approachable.
- Communicates live data status ("Live · Firebase connected" badge, offline warning fallback).

## Visual design & UX direction

- Green color scheme, clean layout.
- Top-level navigation: 4 always-visible tabs (Donor, Receiver, Delivery Tracker, Impact Dashboard); no role switcher.
- Donor Tab: donation form (Category: Food/Clothes/Education, Item Name, Quantity, Condition, Location) with live list of all donations below.
- Receiver Tab: request form (Category, Item Name, Quantity Needed, Urgency High/Medium/Low, Location, Organisation name); each request shows unclaimed same-category donations; multi-select + "Claim / Match" fills a request from multiple donors.
- Delivery Tracker: matched items with a progress meter and status buttons Matched → Collected → Delivered.
- Impact Dashboard: three big summary boxes (delivered Food, Clothes, Education totals) plus a recent-deliveries list.

## Decisions, constraints & rationale

- Data layer: Firebase Firestore, project `relink123`, using user-supplied config (treat Firebase config values as user-provided, never restate them); real-time sync via `onSnapshot` listeners.
- Collections in use: `donations`, `requests`, `matches`.
- Firestore security rules must allow read/write on those collections; open rules acceptable for demo purposes. Note: no authentication is implemented; never store or restate keys/tokens in memory or code.
- Status flow enforced: Matched → Collected → Delivered; only "Delivered" counts toward impact totals.
- Receiver matching allows combining multiple donations into a single request.
- Uses firebase npm package (installed by request); Vite + React with TypeScript, Tailwind classes, lucide-react icons, `@/` path alias per `.bolt/prompt`.

## Open questions & assumptions

- Volunteer role has no dedicated UI beyond the Delivery Tracker; may need volunteer-specific features later.
- No authentication — anyone can read/write Firestore under open demo rules.
- Assumed categories are fixed to Food, Clothes, Education; extensibility unverified.
- Offline handling: UI shows a warning badge but there is no queue/retry for failed writes.
- Removing the role switcher may make the "Receiver shows unclaimed donations" flow accessible to everyone — behavior parity across tabs unverified.