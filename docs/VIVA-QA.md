# ClashFree: viva questions and short answers

**1. What problem does it solve?**
Hand-made timetables have clashes (one teacher in two classes, one room given twice). ClashFree generates a timetable where no teacher, room or section is booked twice, and reports exactly what could not be placed and why.

**2. Why two APIs?**
Separation of concerns. The Core API owns data and security (users, JWT, MongoDB). The Scheduler API only does the heavy calculation, has no database and no login. Each can be tested and deployed on its own, and the Core API is both a REST server (for the browser) and a REST client (of the Scheduler).

**3. How do the two APIs talk?**
The Core API sends an HTTP POST with axios, a JSON body and the secret key in the `x-service-key` header. The Scheduler checks the key (401 if wrong) and answers in JSON. There is a 60 second timeout and a clear 503 if the Scheduler is down. The System page shows this link live.

**4. How does the algorithm work?**
Every course is split into weekly sessions (theory: one per credit hour; lab: one 3-hour session). The hardest sessions go first (labs, teachers with few available days). For each session it tries day, slot and room; if teacher, room and section are all free it places the class and moves on. If a later session cannot be placed it removes the last class and tries the next option. That is backtracking.

**5. Why is the clash check fast?**
Busy maps in memory: for teacher, room and section there is a set of "day-slot" keys, so checking a place is one lookup, not a scan of all classes.

**6. Can every timetable be generated?**
No. If the rules are too tight (for example no lab room is large enough) the algorithm stops with the reason. The Pre-flight check warns about such problems before you press Generate. A step limit stops endless searching.

**7. What are the hard rules?**
One class at a time for each teacher, room and section; labs only in lab rooms and the room must hold the section; teachers only on their available days and within their daily limit.

**8. How is drag and drop kept safe?**
The browser calls `/check` first (green or red). The save route checks again on the server, so a clashing move cannot be saved even with Postman. The test script proves this.

**9. How is security handled?**
bcrypt password hashes, JWT login, role middleware (admin only routes return 403), input validation (400), login rate limit (429), security headers, CORS limited to the client address, service key between the APIs, and admin accounts cannot be created through the public sign-up.

**10. How did you test it?**
Unit tests for validation, rate limiting, heatmap and activity log; the scheduler self-test; a Postman collection; and `smoke-test.js`, which downloads the finished timetable and re-checks every hard rule on its own, so it does not trust the algorithm. I also injected faults (a double-booked teacher, a lab in a lecture room, a server that saves clashes) and the script failed on each one.

**11. Which CLOs does it cover?**
CLO-5: the Express/TypeScript REST server, MongoDB, JWT, middleware, CRUD and status codes, and the API-to-API call. CLO-6: React with hooks, Context, React Router, protected routes, axios instance and a dynamic drag-and-drop interface.

**12. What would you improve next?**
Soft rules (teacher preferences, no gaps), import from CSV, several semesters, email notification when a class moves, and persistent logs.
