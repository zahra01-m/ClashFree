"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerUnavailableError = void 0;
exports.callScheduler = callScheduler;
const axios_1 = __importDefault(require("axios"));
class SchedulerUnavailableError extends Error {
    constructor(msg = 'Scheduler service is unreachable') { super(msg); }
}
exports.SchedulerUnavailableError = SchedulerUnavailableError;
// Created lazily so dotenv has already loaded SCHEDULER_URL / SCHEDULER_KEY
function client() {
    return axios_1.default.create({
        baseURL: process.env.SCHEDULER_URL, // e.g. http://localhost:5001
        timeout: Number(process.env.SCHEDULER_TIMEOUT_MS) || 60000, // free hosts need time to wake up
        headers: { 'x-service-key': process.env.SCHEDULER_KEY ?? '' },
    });
}
async function callScheduler(path, body) {
    try {
        const { data } = await client().post(path, body);
        return data;
    }
    catch (err) {
        const e = err;
        if (!e.response)
            throw new SchedulerUnavailableError(); // down, timeout, wrong URL
        throw e; // 400/401 from the scheduler
    }
}
