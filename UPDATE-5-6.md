# ClashFree update 5 + 6 (combined)

Extract over your project (ClashFree root folder):
  Expand-Archive "$HOME\Downloads\clashfree-update-5-6.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

Update 5 (deployment prep): deploy-prep.js, client/.env.example
  Run:  cd $HOME\Desktop\ClashFree ; node deploy-prep.js

Update 6 (new UI): client/src/theme.css, components/ui.tsx, App.tsx, Navbar, SystemStatus,
  ResourceManager, pages Login / Register / Dashboard / ManageData / TimetablePage

Not restyled yet: TimetableGrid.tsx, GenerateButton.tsx, MyTimetable.tsx
Requires update 3-4 to be extracted first.
