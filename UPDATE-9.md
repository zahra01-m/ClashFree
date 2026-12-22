# ClashFree update 9: dark mode, profile + change password, CSV export, today's classes

Extract over your project:
  Expand-Archive "$HOME\Downloads\clashfree-update-9.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     client/src/theme.ts, components/ThemeToggle.tsx, pages/Profile.tsx, utils/csv.ts
Changed: server/src/controllers/users.controller.ts, server/src/routes/index.ts (PUT /api/account/password)
         client/src: theme.css, App.tsx, components/Navbar.tsx, components/Feedback.tsx,
         pages/TimetablePage.tsx, pages/MyTimetable.tsx
Needs updates 6, 7 and 8 first. No new npm packages.
