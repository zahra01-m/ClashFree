# ClashFree update 11: validation, security, API docs, tests, README, viva notes

Extract over your project (ClashFree root folder):
  Expand-Archive "$HOME\Downloads\clashfree-update-11.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     server/src/middleware/validate.ts, security.ts, server/src/types/index.ts, server/src/docs/openapi.ts
         server/tests/ (middleware.test.js, helpers.test.js, run-all.js), docs/VIVA-QA.md
Changed: server/src/routes/index.ts, client/src/pages/SystemPage.tsx, README.md
Needs update 10 first. No new npm packages.
After extracting:  open http://localhost:5000/api/docs   and run   cd server ; node tests/run-all.js
