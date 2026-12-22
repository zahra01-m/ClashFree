"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.entriesMine = exports.entriesByRoom = exports.entriesByTeacher = exports.entriesBySection = exports.saveMovedEntry = exports.checkMove = exports.generateTimetable = void 0;
const Teacher_1 = __importDefault(require("../models/Teacher"));
const Room_1 = __importDefault(require("../models/Room"));
const Section_1 = __importDefault(require("../models/Section"));
const Course_1 = __importDefault(require("../models/Course"));
const User_1 = __importDefault(require("../models/User"));
const TimetableEntry_1 = __importDefault(require("../models/TimetableEntry"));
const schedulerClient_1 = require("../services/schedulerClient");
/* ---- Mongoose docs -> plain payload for the Scheduler API ---- */
const DAY_NAMES = ['mon', 'tue', 'wed', 'thu', 'fri'];
const toDay = (d) => typeof d === 'number' ? d : DAY_NAMES.indexOf(String(d).slice(0, 3).toLowerCase());
const loadData = async () => {
    const [teachers, rooms, sections, courses] = await Promise.all([
        Teacher_1.default.find().lean(), Room_1.default.find().lean(),
        Section_1.default.find().lean(), Course_1.default.find().lean(),
    ]);
    return {
        teachers: teachers.map((t) => ({
            id: String(t._id), name: t.name,
            availableDays: (t.availableDays ?? []).map(toDay),
            maxPerDay: t.maxLecturesPerDay ?? 4,
        })),
        rooms: rooms.map((r) => ({ id: String(r._id), name: r.name, capacity: r.capacity, type: r.type })),
        sections: sections.map((s) => ({ id: String(s._id), name: s.name, strength: s.strength })),
        courses: courses.map((c) => ({
            id: String(c._id), code: c.code, creditHours: c.creditHours, type: c.type,
            teacherId: String(c.teacher), sectionId: String(c.section),
        })),
    };
};
const sendError = (res, err) => {
    const e = err;
    if (err instanceof schedulerClient_1.SchedulerUnavailableError)
        return res.status(503).json({ message: 'Scheduler service is unavailable, try again shortly' });
    if (e.name === 'CastError')
        return res.status(400).json({ message: 'Invalid id' });
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
};
/* ------------------------------ POST /generate ------------------------------ */
const generateTimetable = async (_req, res) => {
    try {
        const data = await loadData();
        if (data.courses.length === 0)
            return res.status(400).json({ message: 'Add courses first (or run: npm run seed)' });
        const result = await (0, schedulerClient_1.callScheduler)('/generate', data); // API #1 calls API #2
        if (!result.ok)
            return res.status(422).json(result); // tells the admin exactly what failed
        await TimetableEntry_1.default.deleteMany({});
        await TimetableEntry_1.default.insertMany(result.entries.map((e) => ({
            course: e.courseId, teacher: e.teacherId, room: e.roomId, section: e.sectionId,
            day: e.day, startSlot: e.startSlot, duration: e.duration,
        })));
        return res.status(201).json({ message: 'Timetable generated', count: result.entries.length, stats: result.stats });
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.generateTimetable = generateTimetable;
/* --------- shared by /check and PUT /entry/:id so both use one rule set --------- */
const validateMove = async (entryId, day, startSlot, roomId) => {
    const [data, entries] = await Promise.all([loadData(), TimetableEntry_1.default.find().lean()]);
    return (0, schedulerClient_1.callScheduler)('/check', {
        teachers: data.teachers, rooms: data.rooms, sections: data.sections,
        entries: entries.map((e) => ({
            id: String(e._id), courseId: String(e.course), teacherId: String(e.teacher),
            roomId: String(e.room), sectionId: String(e.section),
            day: e.day, startSlot: e.startSlot, duration: e.duration,
        })),
        moved: { id: entryId, day, startSlot, roomId },
    });
};
/* ------------------------------- POST /check ------------------------------- */
const checkMove = async (req, res) => {
    try {
        const { entryId, day, startSlot, roomId } = req.body;
        if (!entryId || day === undefined || startSlot === undefined)
            return res.status(400).json({ message: 'entryId, day and startSlot are required' });
        return res.json(await validateMove(entryId, day, startSlot, roomId)); // { valid, reason? }
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.checkMove = checkMove;
/* --------------------------- PUT /entry/:id (save) --------------------------- */
const saveMovedEntry = async (req, res) => {
    try {
        const { day, startSlot, roomId } = req.body;
        const verdict = await validateMove(req.params.id, day, startSlot, roomId); // never trust the client
        if (!verdict.valid)
            return res.status(409).json(verdict);
        const update = { day, startSlot };
        if (roomId)
            update.room = roomId;
        const saved = await TimetableEntry_1.default.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!saved)
            return res.status(404).json({ message: 'Entry not found' });
        return res.json(saved);
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.saveMovedEntry = saveMovedEntry;
/* ------------------------------ read-only views ------------------------------ */
const populated = (filter) => TimetableEntry_1.default.find(filter)
    .populate('course', 'code title').populate('teacher', 'name')
    .populate('room', 'name').populate('section', 'name').lean();
const entriesBySection = async (req, res) => {
    try {
        const section = await Section_1.default.findOne({ name: req.params.name });
        if (!section)
            return res.status(404).json({ message: `Section ${req.params.name} not found` });
        return res.json(await populated({ section: section._id }));
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.entriesBySection = entriesBySection;
const entriesByTeacher = async (req, res) => {
    try {
        return res.json(await populated({ teacher: req.params.id }));
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.entriesByTeacher = entriesByTeacher;
const entriesByRoom = async (req, res) => {
    try {
        return res.json(await populated({ room: req.params.id }));
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.entriesByRoom = entriesByRoom;
/** GET /timetable/me : teacher sees own classes, student sees own section */
const entriesMine = async (req, res) => {
    try {
        const user = await User_1.default.findById(req.user?.id).lean();
        if (!user)
            return res.status(404).json({ message: 'User not found' });
        if (user.role === 'teacher' && user.teacher)
            return res.json(await populated({ teacher: user.teacher }));
        if (user.role === 'student' && user.section)
            return res.json(await populated({ section: user.section }));
        return res.json([]); // account not linked to a teacher/section yet
    }
    catch (err) {
        return sendError(res, err);
    }
};
exports.entriesMine = entriesMine;
