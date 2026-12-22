# ClashFree update 4: users, register, dashboard, Postman

Extract over your project:
  Expand-Archive "$HOME\Downloads\clashfree-update-4.zip" -DestinationPath "$HOME\Desktop\ClashFree" -Force

New:     server/src/controllers/users.controller.ts, dashboard.controller.ts
         client/src/api/dashboard.ts, pages/Dashboard.tsx, pages/Register.tsx
         postman/ClashFree.postman_collection.json
Changed: server/src/routes/index.ts, client/src/App.tsx, components/Navbar.tsx,
         components/ResourceManager.tsx, pages/ManageData.tsx

ONE manual edit: add this line inside client/src/pages/Login.tsx (needs: import { Link } from 'react-router-dom'):
  <p className="text-sm">No account? <Link className="underline" to="/register">Register</Link></p>
