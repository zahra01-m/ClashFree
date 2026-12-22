"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dns_1 = __importDefault(require("dns"));
dns_1.default.setServers(['8.8.8.8', '1.1.1.1']);
require("dotenv/config");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const routes_1 = __importDefault(require("./routes"));
const errorHandler_1 = require("./middleware/errorHandler");
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: process.env.CLIENT_URL ?? 'http://localhost:5173' }));
app.use(express_1.default.json());
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'core-api' }));
app.use('/api', routes_1.default);
app.use(errorHandler_1.errorHandler);
async function start() {
    for (const key of ['MONGO_URI', 'JWT_SECRET', 'SCHEDULER_URL', 'SCHEDULER_KEY'])
        if (!process.env[key]) {
            console.error(`Missing ${key} in server/.env`);
            process.exit(1);
        }
    await mongoose_1.default.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => console.log(`Core API listening on :${port}`));
}
start().catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
