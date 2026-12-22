"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const scheduler_1 = require("./scheduler");
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: '5mb' }));
// Public health check (Render uses this to know the service is awake)
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'scheduler' }));
// Only the core API (which knows the shared key) may call the real endpoints
function serviceKey(req, res, next) {
    const key = process.env.SERVICE_KEY;
    if (!key || req.header('x-service-key') !== key)
        return res.status(401).json({ message: 'Invalid or missing service key' });
    next();
}
const has = (b, ...fields) => fields.every((f) => Array.isArray(b?.[f]));
app.post('/generate', serviceKey, (req, res) => {
    if (!has(req.body, 'teachers', 'rooms', 'sections', 'courses'))
        return res.status(400).json({ message: 'teachers, rooms, sections, courses are required arrays' });
    res.json((0, scheduler_1.generate)(req.body));
});
app.post('/check', serviceKey, (req, res) => {
    if (!has(req.body, 'teachers', 'rooms', 'sections', 'entries') || !req.body.moved)
        return res.status(400).json({ message: 'teachers, rooms, sections, entries and moved are required' });
    res.json((0, scheduler_1.checkMove)(req.body));
});
const port = Number(process.env.PORT) || 5001;
app.listen(port, () => console.log(`Scheduler service listening on :${port}`));
