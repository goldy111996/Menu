# Autonomous Restaurant AI Menu Agent — Bhatinda Junction
## PRD & Architecture Log

**Last Updated:** February 2026
**App URL:** https://smart-stock-menu.preview.emergentagent.com

---

## Original Problem Statement
Build a web interface for an "Autonomous Restaurant AI Menu Agent" that:
1. Accepts 3 CSV/Excel dataset uploads (Menu Sheet, Order Data, Ingredient & Recipe Costing)
2. Cross-references data by Item Name to compute True Contribution Margin and Order Volume
3. Displays an Executive Summary with AOV, GMV, Retention Rate, and Stock Risk metrics
4. Shows an interactive Menu Matrix scatter plot (Stars, Puzzles, Plowhorses, Dogs quadrants)
5. Provides AI-powered Action Triggers for AOV/GMV, Margin Recovery, Retention, and Stock Guard
6. Theme: Light mode, North Indian restaurant "Bhatinda Junction"

## User Choices
- Theme: Light mode (clean white/warm stone)
- AI: GPT-5.4 via Emergent Universal Key
- Demo data: Bhatinda Junction North Indian restaurant (18 items)
- Action buttons: Sonner toast confirmation

---

## Architecture

### Backend (FastAPI + MongoDB)
- `GET /api/demo-data` — Returns 18 pre-loaded North Indian menu items with metrics
- `POST /api/process-upload` — Parses 3 CSV/Excel files, cross-references, computes margins
- `POST /api/analyze-triggers` — Calls GPT-5.4 to generate 12 AI recommendations (4 categories × 3 each)
- `POST /api/log-action` — Logs activated actions to MongoDB
- `GET /api/action-logs` — Retrieves action history

### Frontend (React + Recharts + Shadcn UI)
- **UploadPage** — Drag-and-drop for 3 files + "Load Demo" button
- **DashboardPage** — Layout container
- **Header** — Sticky header with logo, AI status, Refresh AI button
- **MetricCards** — 4 summary cards (AOV, GMV, Retention, Stock Risk)
- **MenuMatrix** — Recharts ScatterChart with 4-quadrant ReferenceArea shading
- **ActionTriggers** — Shadcn Tabs × 4 categories with AI trigger cards
- **ItemDetailPanel** — Shadcn Sheet with ingredient table, sparkline trend, repeat rate bar

---

## What's Been Implemented (Feb 2026)

### Core MVP ✅
- [x] Upload page with drag-and-drop for 3 files (CSV/Excel)
- [x] Demo data: 18 North Indian dishes for Bhatinda Junction
- [x] File parsing and data cross-referencing (pandas + openpyxl)
- [x] True Contribution Margin calculation (Price - Ingredient Cost)
- [x] Dynamic quadrant classification (median-based or fixed thresholds)
- [x] 4 Executive Metric Cards: AOV ₹416, GMV ₹6.2L, Retention 62.3%, Stock 3 Alerts
- [x] Interactive Recharts ScatterChart with colored quadrant areas
- [x] Clickable scatter nodes opening Item Detail Side Panel
- [x] Item Detail Panel: ingredient cost breakdown, 7-day sparkline, repeat rate bar
- [x] Action Triggers panel with 4 tabs
- [x] AI triggers via GPT-5.4 (with fallback to rule-based triggers)
- [x] Sonner toast on action button clicks
- [x] Action logging to MongoDB
- [x] Sticky header with Back + Refresh AI buttons

---

## Demo Data (Bhatinda Junction — 18 Items)

| Quadrant    | Items                                               |
|-------------|-----------------------------------------------------|
| Stars       | Butter Chicken, Veg Dum Biryani, Dal Makhani, Rajma Chawal, Chole Bhature |
| Puzzles     | Tandoori Chicken, Paneer Tikka, Palak Paneer, Kadai Paneer, Shahi Paneer |
| Plowhorses  | Naan, Masala Chai, Samosa, Tandoori Paratha, Jeera Rice |
| Dogs        | Gulab Jamun, Kulcha, Phirni                         |

**Thresholds:** Volume ≥ 160 orders/month, Margin ≥ ₹110

---

## Test Results
- Backend: 100% (11/11 API tests passing)
- Frontend: 95% (all critical flows working)

---

## Prioritized Backlog

### P0 (Critical — Must Have)
- [x] All implemented in MVP

### P1 (Important — Next Sprint)
- [ ] Actual CSV sample file downloads for users to test with
- [ ] Multi-session support (save/load multiple restaurant datasets)
- [ ] Export dashboard as PDF report
- [ ] Date range filtering for historical order analysis

### P2 (Nice to Have)
- [ ] Real-time ingredient price sync from supply APIs
- [ ] Automated WhatsApp/email alerts for stock risks
- [ ] A/B testing for bundle suggestions
- [ ] Multi-outlet support (chain restaurant view)
- [ ] Heatmap view of order patterns by time of day

---

## Next Action Items
1. Add sample CSV download links on the upload page
2. Implement date range picker for order history filtering
3. Add PDF export for the dashboard
4. Enable multi-restaurant profile switching
