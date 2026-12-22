"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActivity = void 0;
exports.activityLogger = activityLogger;
const MAX = 50;
const buffer = [];
let counter = 0;
const labelFor = (path) => path.startsWith('/generate') ? 'Generate timetable'
    : path.startsWith('/check') ? 'Check a move'
        : path.startsWith('/entry') ? 'Save a moved class'
            : 'Timetable request';
/** Express middleware: remembers the last 50 POST / PUT calls under /timetable (kept in memory only). */
function activityLogger(req, res, next) {
    if (req.method !== 'POST' && req.method !== 'PUT')
        return next();
    const started = Date.now();
    const path = req.path; // relative to /timetable
    res.on('finish', () => {
        buffer.unshift({
            id: ++counter, time: new Date().toISOString(), label: labelFor(path),
            method: req.method, path: `/timetable${path}`, status: res.statusCode, ms: Date.now() - started,
        });
        if (buffer.length > MAX)
            buffer.length = MAX;
    });
    next();
}
const getActivity = () => buffer.slice();
exports.getActivity = getActivity;
