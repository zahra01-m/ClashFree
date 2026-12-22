# ClashFree update 8: better UI (toasts, popups, charts, search, print, mobile menu)

Extract over your project:
  Expand-Archive "$HOME\Downloads\clashfree-update-8.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     client/src/components/Feedback.tsx
Changed: server/src/controllers/dashboard.controller.ts (chart data)
         client/src: theme.css, App.tsx, api/dashboard.ts, components/Navbar.tsx, ResourceManager.tsx,
         GenerateButton.tsx, TimetableGrid.tsx, pages/Dashboard.tsx, TimetablePage.tsx, MyTimetable.tsx
Needs updates 6 and 7 first. No new npm packages. Server restarts itself (ts-node-dev).
