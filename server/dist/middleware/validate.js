"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveMoveSchema = exports.checkMoveSchema = exports.courseSchema = exports.sectionSchema = exports.roomSchema = exports.teacherSchema = void 0;
exports.validate = validate;
const OBJECT_ID = /^[a-f\d]{24}$/i;
/** Checks one value. Returns an error text, or '' when it is fine (the cleaned value is stored in `out`). */
function checkValue(key, rule, v, out) {
    const label = rule.label ?? key;
    switch (rule.type) {
        case 'string': {
            if (typeof v !== 'string')
                return `${label} must be text`;
            const t = v.trim();
            if (t === '')
                return `${label} is required`;
            if (t.length > (rule.max ?? 100))
                return `${label} is too long (max ${rule.max ?? 100} characters)`;
            out[key] = t;
            return '';
        }
        case 'number': {
            const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
            if (!Number.isFinite(n))
                return `${label} must be a number`;
            if (rule.integer && !Number.isInteger(n))
                return `${label} must be a whole number`;
            if (rule.min !== undefined && n < rule.min)
                return `${label} must be at least ${rule.min}`;
            if (rule.max !== undefined && n > rule.max)
                return `${label} must be at most ${rule.max}`;
            out[key] = n;
            return '';
        }
        case 'enum':
            return typeof v === 'string' && rule.values?.includes(v) ? '' : `${label} must be one of: ${rule.values?.join(', ')}`;
        case 'days': {
            if (!Array.isArray(v) || v.length === 0)
                return `${label} needs at least one day`;
            if (!v.every((d) => Number.isInteger(d) && d >= 0 && d <= 4))
                return `${label} must only contain days 0 (Mon) to 4 (Fri)`;
            if (new Set(v).size !== v.length)
                return `${label} has a day twice`;
            return '';
        }
        case 'id':
            return typeof v === 'string' && OBJECT_ID.test(v) ? '' : `${label} is not a valid id`;
    }
}
/**
 * Express middleware factory. `create` demands every required field; `update` only checks the fields that were sent.
 * On failure it answers 400 { message, errors[] } and the controller never runs.
 */
function validate(schema, mode = 'create') {
    return (req, res, next) => {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const errors = [];
        const clean = {};
        for (const [key, rule] of Object.entries(schema)) {
            const sent = key in body && body[key] !== undefined && body[key] !== null && body[key] !== '';
            if (!sent) {
                if (rule.required && (mode === 'create' || key in body))
                    errors.push(`${rule.label ?? key} is required`);
                continue;
            }
            const err = checkValue(key, rule, body[key], clean);
            if (err)
                errors.push(err);
        }
        if (errors.length) {
            const payload = { message: errors.join('. '), errors };
            return void res.status(400).json(payload);
        }
        Object.assign(body, clean); // trimmed text, numbers instead of numeric strings
        req.body = body;
        next();
    };
}
// ---- schemas used by the routes ----
exports.teacherSchema = {
    name: { type: 'string', required: true, label: 'Name' },
    department: { type: 'string', label: 'Department' },
    availableDays: { type: 'days', label: 'Available days' },
    maxLecturesPerDay: { type: 'number', required: true, integer: true, min: 1, max: 8, label: 'Max lectures per day' },
};
exports.roomSchema = {
    name: { type: 'string', required: true, label: 'Room name' },
    capacity: { type: 'number', required: true, integer: true, min: 1, max: 1000, label: 'Capacity' },
    type: { type: 'enum', values: ['lecture', 'lab'], label: 'Room type' },
};
exports.sectionSchema = {
    name: { type: 'string', required: true, label: 'Section name' },
    strength: { type: 'number', required: true, integer: true, min: 1, max: 500, label: 'Strength' },
};
exports.courseSchema = {
    code: { type: 'string', required: true, max: 20, label: 'Course code' },
    title: { type: 'string', required: true, label: 'Title' },
    creditHours: { type: 'number', required: true, integer: true, min: 1, max: 6, label: 'Credit hours' },
    type: { type: 'enum', values: ['theory', 'lab'], label: 'Course type' },
    teacher: { type: 'id', required: true, label: 'Teacher' },
    section: { type: 'id', required: true, label: 'Section' },
};
exports.checkMoveSchema = {
    entryId: { type: 'id', required: true, label: 'entryId' },
    day: { type: 'number', required: true, integer: true, min: 0, max: 4, label: 'day' },
    startSlot: { type: 'number', required: true, integer: true, min: 0, max: 7, label: 'startSlot' },
};
exports.saveMoveSchema = {
    day: exports.checkMoveSchema.day,
    startSlot: exports.checkMoveSchema.startSlot,
};
