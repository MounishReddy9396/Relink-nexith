# Project memory

## Product intent & audience

- RELINK ("Smart Community Resource Rescue Network") — demo-friendly community donation-matching web app.
- Three roles: Donors, Receivers (NGOs/schools), Volunteers (delivery).
- Core flow: donate → request → match (multi-donation to one request) → deliver → impact stats.
- Prominent Role Switcher at top toggles roles for easy live demos.
- Geography focus: Kuppam and nearby towns (Hosur, Krishnagiri, Vaniyambadi, Chittoor, Bangalore).

## Brand personality & voice

- Dark-emerald "command-center" aesthetic: sleek, techy, rescue-oriented.
- Communicates live data status ("Live · Firebase connected" badge, offline warning fallback).

## Visual design & UX direction

- Dark emerald theme with glassmorphism cards, hover lift animations, gradient headline.
- Gradient progress bars show partial fulfillment on requests/matches (e.g., "40 / 100 · 40%").
- Pulsing color-coded urgency badges: red = High, amber = Medium, green = Low.
- Lucide icons for categories (Food, Clothes, Education) and logos.
- Structure: top Role Switcher + 4 tabs (Donor, Receiver, Delivery Tracker, Impact Dashboard); on mobile tabs move to a fixed bottom bar.
- Donor tab: form (Category, Item Name, Quantity, Condition, Location) + live donation list.
- Receiver tab: request form (Category, Item, Qty Needed, Urgency, Location, Organisation); each open request lists unclaimed same-category donations with multi-select Claim/Match, plus "✨ Auto-Match Best Donors" one-click button.
- Delivery Tracker: match cards with progress meters, status flow buttons, PIN input gate.
- Impact Dashboard: bar + donut charts (Recharts) of delivered items by category, live CO2/waste-saved counter, interactive Leaflet OpenStreetMap (no API key) with green donation pins and red urgent-request pins; known towns geocoded, unknown locations pinned nearby.

## Decisions, constraints & rationale

- Data layer: Firebase Firestore, project `relink123`, user-supplied config; real-time `onSnapshot` sync. Collections: `donations`, `requests`, `matches` — must not be renamed/removed; upgrades only add fields.
- Match documents gain a `pin` field (random 4-digit pickup PIN) for new matches; legacy matches without PIN skip the PIN check for backward compatibility.
- Anti-fraud: Delivery Tracker requires entering the match's PIN to unlock "Mark Collected"; then Collected → Delivered.
- Auto-Match ranks unclaimed same-category donations by location proximity and urgency, combining partial donations up to 100% of requested quantity.
- Status flow Matched → Collected → Delivered; only "Delivered" counts toward impact totals and CO2/waste counter.
- Uses `firebase`, `recharts`, `leaflet` (installed by request); Vite + React with TypeScript.
- Firestore open read/write rules acceptable for demo; no authentication implemented.

## Open questions & assumptions

- Volunteer role has no dedicated UI beyond Delivery Tracker.
- Categories fixed to Food, Clothes, Education; extensibility unverified.
- Offline handling: warning badge only, no queue/retry for failed writes.
- Leaflet uses hardcoded town coordinates plus approximation for other locations; real geocoding not implemented.
- Assume PIN stored in plaintext in Firestore is acceptable for demo; not secure for production.