# DC-MATRIX 2026/27 • Autonomous Dixon-Coles 1&GG / 2&GG Engine

100% Zero-Manual-Input quantitative football analytics terminal locked exclusively to **12 Approved Core BTTS Clubs**:

- **Netherlands Eredivisie (71% BTTS):** FC Groningen, FC Utrecht, PSV Eindhoven, Sparta Rotterdam, NEC Nijmegen
- **Netherlands Eerste Divisie:** ADO Den Haag (100% Home BTTS)
- **Germany Bundesliga:** FC Augsburg
- **Switzerland Super League (67.5% BTTS):** FC Zürich, FC Thun
- **Switzerland Challenge League:** FC Vaduz
- **Australia A-League (65% BTTS):** Melbourne City, Melbourne Victory

## Key Capabilities
- **100% Autopilot Scanning:** Auto-scans live schedules on launch and on a 60-second refresh cycle with zero manual forms, sliders, or inputs.
- **Calibrated Dixon-Coles + De-Vig Engine:** 10×10 Bivariate Poisson matrix with Dixon-Coles `ρ` low-score correction, score-state consolation adjustment (`2-0 → 2-1`, `3-0 → 3-1`), 30% De-Vig market anchor blending, and automatic 15% portfolio slate Kelly risk cap.
- **3 Quick Filters & 3 Hard Exclusion Rules:** Enforces `Fav CS < 30%` (hard cap `≤ 35%`), `Dog FTS ≤ 25%` / `Venue FTS ≤ 33%` / `4 of last 5` / `Dog xG ≥ 1.0`, `Both Teams BTTS ≥ 55%`, and `Combined xG > 3.0 & xGA > 2.0`.
- **Auto-Optimal Daily Ticket, Auto-Ledger & CLV, and 32-Strategy Grid-Optimized Backtester.**

## Local Development
```bash
npm install
npm run dev
npm run build
```
