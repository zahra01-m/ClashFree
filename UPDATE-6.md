# ClashFree update 6: new UI (palette, animation, cards)

Extract over your project:
  Expand-Archive "$HOME\Downloads\clashfree-update-6.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     client/src/theme.css, client/src/components/ui.tsx
Changed: App.tsx, components/Navbar.tsx, components/SystemStatus.tsx, components/ResourceManager.tsx,
         pages/Login.tsx, Register.tsx, Dashboard.tsx, ManageData.tsx, TimetablePage.tsx

Not restyled yet (files not available to me): components/TimetableGrid.tsx, components/GenerateButton.tsx, pages/MyTimetable.tsx
No new npm packages. Fonts load from Google Fonts (internet needed, falls back to system fonts).
