# ClashFree update 10: System page, pre-flight check, dashboard heatmap, undo, full verification script

Extract over your project (ClashFree root folder):
  Expand-Archive "$HOME\Downloads\clashfree-update-10.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     smoke-test.js (root), server/src/services/activityLog.ts, server/src/services/stats.ts
         client/src/pages/SystemPage.tsx, components/PreflightCheck.tsx, utils/preflight.ts
Changed: server/src/controllers/system.controller.ts, dashboard.controller.ts, routes/index.ts
         client/src: theme.css, App.tsx, api/system.ts, api/dashboard.ts, components/Navbar.tsx,
         components/TimetableGrid.tsx, pages/Dashboard.tsx, pages/TimetablePage.tsx
Needs updates 6, 7, 8 and 9 first. No new npm packages.

Run the full check (servers must be running):
  node smoke-test.js
