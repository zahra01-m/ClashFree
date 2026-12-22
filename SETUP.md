# ClashFree setup (Windows PowerShell)

Final folder layout:
  ClashFree/
    scheduler-service/   (you already have this)
    server/              (new, from this zip)
    client/              (created with Vite, then client-src is copied into it)

1) Clean old files, extract this zip into ClashFree
   cd $HOME\Desktop\ClashFree
   Remove-Item core-api, client-additions, server, scheduler-service\server -Recurse -Force
   Expand-Archive "$HOME\Downloads\clashfree-fixed.zip" -DestinationPath .

2) Terminal 1 - scheduler
   cd $HOME\Desktop\ClashFree\scheduler-service
   notepad .env        (set SERVICE_KEY=clashfree-key-12345, save)
   npm run dev

3) Terminal 2 - server
   cd $HOME\Desktop\ClashFree\server
   npm install
   copy .env.example .env
   notepad .env        (fill MONGO_URI, JWT_SECRET, SCHEDULER_KEY=clashfree-key-12345)
   npm run seed
   npm run dev

4) Terminal 3 - client
   cd $HOME\Desktop\ClashFree
   npm create vite@latest client -- --template react-ts
   cd client
   npm install
   npm i react-router-dom axios @dnd-kit/core tailwindcss @tailwindcss/vite
   Remove-Item src -Recurse -Force
   Copy-Item ..\client-src\src . -Recurse
   Copy-Item ..\client-src\vite.config.ts . -Force
   Copy-Item ..\client-src\.env . -Force
   npm run dev

5) Open http://localhost:5173  -> login admin@clashfree.com / admin123
