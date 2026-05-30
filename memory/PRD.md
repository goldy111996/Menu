# Autonomous Restaurant AI Menu Agent + Supply Chain Hub — Bhatinda Junction
## PRD & Architecture Log

**Last Updated:** May 2026
**App URL:** https://github-bridge-31.preview.emergentagent.com

---

## Original Problem Statement (v2 — Supply Chain Extension)
Extend the previously built "Autonomous Menu Agent Dashboard" by adding a highly
automated procurement layer: **Autonomous Supply Chain & Vendor WhatsApp Fulfillment Hub**.

It must ingest Vendor & Supplier data alongside Menu / Order / Recipe and compute:
1. Predictive Burn-Rate / Stock Velocity per ingredient.
2. Revenue-At-Risk Matrix (financial impact if an ingredient stocks out).
3. Least-Cost Routing across vendors honouring MOQ + lead time.

UI components delivered:
- **Revenue-At-Risk Live Feed** with stockout-runway progress bars and ₹ revenue toll.
- **Vendor Price Comparison Grid** with emerald "Cheapest" badge.
- **WhatsApp Draft Queue** with smartphone-style chat bubbles.
- **Execution Mode toggle** (Co-Pilot Approval vs Fully Autonomous + 11:00 PM scheduler).
- **Activity Ledger** showing past dispatches and savings.

## User Choices (v2)
- WhatsApp dispatch: **Fully simulated** (no Twilio).
- Continue using `GPT-5.4` via Emergent Universal Key for Action Triggers.
- Demo path: ten seeded vendors mapped to all 18 dish ingredients.

---

## Architecture

### Backend (FastAPI + MongoDB)
v1 (Menu Agent — unchanged):
- `GET /api/demo-data`, `POST /api/process-upload`, `POST /api/analyze-triggers`,
  `POST /api/log-action`, `GET /api/action-logs`

v2 (Procurement — new):
- `GET  /api/procurement/vendors` — static vendor catalog (10 vendors)
- `POST /api/procurement/inventory` — burn rate, revenue at risk, vendor routing, draft queue
- `GET  /api/procurement/vendor-comparison/{ingredient}` — vendor options for an ingredient
- `POST /api/procurement/dispatch` — simulated WhatsApp dispatch → `procurement_log`
- `GET  /api/procurement/activity-log` — past dispatches
- `GET  /api/procurement/schedule` — scheduler config
- `POST /api/procurement/schedule` — persist enabled flag + cutoff_time

New module: `backend/procurement.py` (vendor catalog, recipe parsing, simulated stock
seeds, least-cost routing, WhatsApp draft message builder).

### Frontend (React + Recharts + Shadcn UI)
- **DashboardPage** now has a tab switcher: `Menu Matrix` | `Fulfillment Hub`
- New `components/procurement/`:
  - `FulfillmentHub.jsx` — hero strip + container
  - `RevenueAtRiskFeed.jsx` — live ingredient cards with pulse animation on critical rows
  - `VendorComparisonGrid.jsx` — expandable sub-table inside each ingredient row
  - `WhatsAppDraftQueue.jsx` — chat-bubble cards with Approve & Send button
  - `ExecutionModeToggle.jsx` — Co-Pilot vs Autonomous + scheduler widget
  - `ActivityLedger.jsx` — dispatch history

### Stock Simulation Design
- Per ingredient, monthly consumption = Σ(item.volume × parsed recipe quantity).
- Hourly burn = monthly / (30 × 24).
- Seeded runway: Fresh Cream 3.5h, Pure Ghee 4.2h, Chicken Leg Quarter 2.8h (critical);
  Cottage Cheese 14h, Tomatoes 18h (warning); all others ~3-5 days.
- Critical threshold = 8h burn, warning threshold = 24h burn.
- Suggested order = 5 days of burn.

### Least-Cost Routing
- Filter vendor catalog by recipe-ingredient keyword match.
- For each compliant vendor, compute total cost = ceil(suggested / pack_units) × price,
  honouring MOQ (rounded up). Cheapest total wins (emerald badge).
- Drafts grouped by chosen vendor → one WhatsApp message per vendor.

---

## What's Been Implemented

### v1 — Core MVP (Feb 2026) ✅
- Upload page (3 CSV/Excel files), drag-drop + Load Demo
- 18 North Indian dishes for Bhatinda Junction
- Menu Matrix scatter (Stars/Puzzles/Plowhorses/Dogs)
- 4 Executive Metric cards (AOV/GMV/Retention/Stock)
- AI Action Triggers (12 recos via GPT-5.4 with fallback)
- Item Detail side panel
- MongoDB action logging

### v2 — Supply Chain Hub (May 2026) ✅
- 10-vendor catalog with WhatsApp numbers, pack/MOQ/lead time
- Per-ingredient burn rate + hours-to-stockout calculations
- Revenue-at-Risk live feed with progress bars and ₹ projected loss
- Vendor Comparison Grid (emerald cheapest badge, savings vs alt)
- WhatsApp Draft Queue (smartphone-style chat bubbles)
- Execution Mode toggle: Co-Pilot (manual approval) and Autonomous (11 PM scheduler)
- Activity Ledger persistence in MongoDB `procurement_log`
- Scheduler config persistence in MongoDB `procurement_config`

### v2.1 — Negotiation Assistant (May 2026) ✅
- Hand-curated 30-day baseline prices for 6 (vendor, ingredient) pairs
- `find_negotiation_candidates` flags any cheapest-vendor quote drifting >7% above baseline
- GPT-5.2 (Emergent Universal Key) drafts a polite WhatsApp counter-offer per candidate
- Deterministic fallback message when LLM is unavailable
- One-click "Send Counter-Offer" → simulated dispatch logged with `kind='negotiation'` in `procurement_log`
- Activity Ledger renders negotiation events distinctly with drift % and potential savings

### Test Results
- v2 Backend: 20/20, Frontend: 100%
- v2.1 Backend: 16/16 (7 new negotiation + 9 procurement regression), Frontend: 100%

---

## Prioritized Backlog

### P0 (Critical — Must Have)
- [x] All v1 and v2 features implemented and tested.

### P1 (Important — Next Sprint)
- [ ] Allow vendor sheet upload (4th drop zone on upload page) to override demo vendors
- [ ] Multi-vendor draft split (when one ingredient is cheaper at vendor A and another at vendor B but combined order at vendor C beats both totals)
- [ ] PDF export for purchase orders
- [ ] Date range filtering for historical order analysis

### P2 (Nice to Have)
- [ ] Real-time WebSocket inventory burn-down ticker
- [ ] Twilio WhatsApp integration toggle (currently fully simulated)
- [ ] APScheduler backend cron that actually fires at the configured cutoff
- [ ] Multi-outlet support (chain restaurant view)
- [ ] Vendor performance dashboard (on-time %, invoice accuracy)

---

## Next Action Items
1. Add vendor sheet upload as a 4th drop zone on `/`
2. Wire real APScheduler cron to fire autonomous drafts at the saved cutoff_time
3. Add PDF export for the dashboard + purchase orders
4. Build vendor performance scorecard (deferred to Sprint 3)
