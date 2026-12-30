# Project memory

## Product intent & audience

- RELINK ("Smart Community Resource Rescue Network") — community donation-matching web app.
- Core flow: donate → request → match multiple donations to one request → deliver → impact stats.
- Roles now surfaced as role views rather than the old four-tab bar: includes Donor, Receiver, Delivery/Agent view, Impact/Admin view with charts and maps. All views visible without role gating; no "Demo as" switcher.
- Entry point is a dark login portal offering four 1-click demo accounts (account selection only; credentials are never stored in memory or code).
- Live connection badge remains next to the RELINK header.

## Brand personality & voice

- Green-themed, community/rescue-oriented tone; clean and approachable.
- Communicates live data status ("Live · Firebase connected" badge, offline warning fallback).

## Visual design & UX direction

- Green color scheme, clean layout; dark login portal as the entry screen.
- Category set expanded: Food, Clothes, Education, plus Medical and Electronics; shared category badge component handles all five.
- Donor view: donation form (category, item name, quantity, condition, location) with live list of donations.
- Receiver view: request form (category, item, quantity needed, urgency, location, organisation); requests show unclaimed same-category donations; multi-select "Claim / Match" fills one request from multiple donors.
- Delivery/agent view: matched items with progress meter and status buttons (Matched → Collected → Delivered), plus map-based tracking (react-leaflet).
- Impact/admin view: big summary totals per category, recent deliveries, charts (recharts).

## Decisions, constraints & rationale

- Data layer: Firebase Firestore, real-time sync via `onSnapshot`; collections: `donations`, `requests`, `matches`. Firebase config is user-supplied — never restate its values.
- Dependencies include `firebase`, `recharts`, `leaflet`, `react-leaflet` (recharts + leaflet/react-leaflet were reinstalled after being lost in an interrupted session; they are required imports for admin/agent views).
- Removed four orphaned files from the old tab layout (imported by nothing, used outdated data shape).
- A leftover PIN field reference was cleaned up; no PIN/auth storage in code or memory. No real authentication implemented — open demo Firestore rules.
- Status flow enforced: Matched → Collected → Delivered; only "Delivered" counts toward impact totals.
- Vite + React with TypeScript, Tailwind classes, lucide-react icons, `@/` path alias per `.bolt/prompt`.

## Open questions & assumptions

- Volunteer-specific features beyond the delivery/agent view may still be needed.
- No authentication — anyone can read/write Firestore under open demo rules.
- Category list (now five) assumed fixed; extensibility unverified.
- Offline handling shows a warning badge only; no queue/retry for failed writes.
- Cross-view behavior parity (e.g., receiver matching accessible to everyone) unverified after the role-view refactor.