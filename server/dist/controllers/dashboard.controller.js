"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dashboardStats = void 0;
const Course_1 = __importDefault(require("../models/Course"));
const Room_1 = __importDefault(require("../models/Room"));
const Section_1 = __importDefault(require("../models/Section"));
const Teacher_1 = __importDefault(require("../models/Teacher"));
const TimetableEntry_1 = __importDefault(require("../models/TimetableEntry"));
const User_1 = __importDefault(require("../models/User"));
const stats_1 = require("../services/stats");
const crud_1 = require("./crud");
const WEEK_SLOTS = 5 * 8; // 5 days x 8 hourly slots
/** GET /api/dashboard/stats (admin) - counts and chart data for the dashboard page. */
exports.dashboardStats = (0, crud_1.wrap)(async (_req, res) => {
    const [teachers, rooms, sections, courses, labCourses, entries, admins, teacherUsers, studentUsers, teacherUsersUnlinked, studentUsersUnlinked] = await Promise.all([
        Teacher_1.default.countDocuments(), Room_1.default.countDocuments(), Section_1.default.countDocuments(), Course_1.default.countDocuments(),
        Course_1.default.countDocuments({ type: 'lab' }), TimetableEntry_1.default.countDocuments(),
        User_1.default.countDocuments({ role: 'admin' }), User_1.default.countDocuments({ role: 'teacher' }), User_1.default.countDocuments({ role: 'student' }),
        User_1.default.countDocuments({ role: 'teacher', teacher: { $exists: false } }),
        User_1.default.countDocuments({ role: 'student', section: { $exists: false } }),
    ]);
    // Chart data, computed from the placed classes (a few hundred rows at most)
    const placed = await TimetableEntry_1.default.find().populate('teacher', 'name').populate('room', 'name').lean();
    const perDay = [0, 0, 0, 0, 0];
    const teacherHours = new Map();
    const roomHours = new Map();
    for (const e of placed) {
        perDay[e.day] = (perDay[e.day] ?? 0) + e.duration;
        if (e.teacher?.name)
            teacherHours.set(e.teacher.name, (teacherHours.get(e.teacher.name) ?? 0) + e.duration);
        if (e.room?.name)
            roomHours.set(e.room.name, (roomHours.get(e.room.name) ?? 0) + e.duration);
    }
    const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    res.json({
        teachers, rooms, sections, courses, labCourses, theoryCourses: courses - labCourses, entries,
        users: { admins, teachers: teacherUsers, students: studentUsers },
        unlinkedUsers: teacherUsersUnlinked + studentUsersUnlinked,
        perDay,
        heatmap: (0, stats_1.buildHeatmap)(placed),
        topTeachers: top(teacherHours).map(([name, hours]) => ({ name, hours })),
        roomUsage: top(roomHours).map(([name, hours]) => ({ name, hours, percent: Math.round((hours / WEEK_SLOTS) * 100) })),
    });
});
