# ClashFree update 2: admin data entry pages

Extract over your project (overwrites changed files):
  Expand-Archive "$HOME\Downloads\clashfree-update-2.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:      client/src/api/resources.ts, components/ResourceManager.tsx, pages/ManageData.tsx
Changed:  client/src/App.tsx, components/Navbar.tsx, pages/TimetablePage.tsx, hooks/useTimetable.ts
          server/src/controllers/crud.ts, server/src/routes/index.ts
