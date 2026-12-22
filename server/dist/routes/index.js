"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const role_1 = require("../middleware/role");
const crud_1 = require("../controllers/crud");
const auth_controller_1 = require("../controllers/auth.controller");
const timetable_controller_1 = require("../controllers/timetable.controller");
const dashboard_controller_1 = require("../controllers/dashboard.controller");
const users_controller_1 = require("../controllers/users.controller");
const system_controller_1 = require("../controllers/system.controller");
const activityLog_1 = require("../services/activityLog");
const openapi_1 = require("../docs/openapi");
const security_1 = require("../middleware/security");
const validate_1 = require("../middleware/validate");
const Teacher_1 = __importDefault(require("../models/Teacher"));
const Room_1 = __importDefault(require("../models/Room"));
const Section_1 = __importDefault(require("../models/Section"));
const Course_1 = __importDefault(require("../models/Course"));
const TimetableEntry_1 = __importDefault(require("../models/TimetableEntry"));
const api = (0, express_1.Router)();
api.use(security_1.securityHeaders);
// --- API documentation (Swagger UI) ---
api.get('/openapi.json', (_req, res) => { res.json(openapi_1.spec); });
api.get('/docs', (_req, res) => { res.type('html').send(openapi_1.docsHtml); });
// --- limits on password guessing and spam sign-ups ---
const loginLimit = (0, security_1.rateLimit)({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many login attempts. Please wait a few minutes and try again.' });
const registerLimit = (0, security_1.rateLimit)({ windowMs: 60 * 60 * 1000, max: 10, message: 'Too many sign-ups from this address. Please try again later.' });
// --- health / system status ---
api.get('/health', system_controller_1.health); // public, for Render
api.get('/system/status', auth_1.auth, (0, role_1.allowRoles)('admin'), system_controller_1.systemStatus); // Core API -> Scheduler API check
api.get('/system/activity', auth_1.auth, (0, role_1.allowRoles)('admin'), system_controller_1.activity); // recent timetable calls
// --- auth (public) ---
api.post('/auth/register', registerLimit, auth_controller_1.register);
api.post('/auth/login', loginLimit, auth_controller_1.login);
// --- CRUD for admin ---
const crudRoutes = (path, model, populate, hooks, schema) => {
    const c = (0, crud_1.crud)(model, populate, hooks);
    const r = (0, express_1.Router)();
    r.use(auth_1.auth, (0, role_1.allowRoles)('admin'));
    r.get('/', c.list);
    r.get('/:id', c.get);
    r.post('/', (0, validate_1.validate)(schema, 'create'), c.create);
    r.put('/:id', (0, validate_1.validate)(schema, 'update'), c.update);
    r.delete('/:id', c.remove);
    api.use(path, r);
};
// Protect data that other records depend on
crudRoutes('/teachers', Teacher_1.default, '', {
    canDelete: async (id) => (await Course_1.default.exists({ teacher: id }))
        ? 'This teacher is assigned to courses. Delete or reassign those courses first.' : null,
}, validate_1.teacherSchema);
crudRoutes('/rooms', Room_1.default, '', {
    canDelete: async (id) => (await TimetableEntry_1.default.exists({ room: id }))
        ? 'This room is used in the current timetable. Regenerate the timetable without it first.' : null,
}, validate_1.roomSchema);
crudRoutes('/sections', Section_1.default, '', {
    canDelete: async (id) => (await Course_1.default.exists({ section: id }))
        ? 'This section has courses. Delete those courses first.' : null,
}, validate_1.sectionSchema);
crudRoutes('/courses', Course_1.default, 'teacher section', {
    afterDelete: async (id) => { await TimetableEntry_1.default.deleteMany({ course: id }); }, // remove its placed classes
}, validate_1.courseSchema);
// --- users (admin creates teacher / student accounts and links them) ---
const u = (0, express_1.Router)();
u.use(auth_1.auth, (0, role_1.allowRoles)('admin'));
u.get('/', users_controller_1.listUsers);
u.get('/:id', users_controller_1.getUser);
u.post('/', users_controller_1.createUser);
u.put('/:id', users_controller_1.updateUser);
u.delete('/:id', users_controller_1.removeUser);
api.use('/users', u);
// --- dashboard ---
api.get('/dashboard/stats', auth_1.auth, (0, role_1.allowRoles)('admin'), dashboard_controller_1.dashboardStats);
// --- account (any logged-in user) ---
api.put('/account/password', auth_1.auth, users_controller_1.changePassword);
// --- timetable ---
const t = (0, express_1.Router)();
t.post('/generate', auth_1.auth, (0, role_1.allowRoles)('admin'), timetable_controller_1.generateTimetable);
t.post('/check', auth_1.auth, (0, role_1.allowRoles)('admin'), (0, validate_1.validate)(validate_1.checkMoveSchema), timetable_controller_1.checkMove);
t.put('/entry/:id', auth_1.auth, (0, role_1.allowRoles)('admin'), (0, validate_1.validate)(validate_1.saveMoveSchema), timetable_controller_1.saveMovedEntry);
t.get('/me', auth_1.auth, timetable_controller_1.entriesMine); // must stay above the :param routes
t.get('/teacher/:id', auth_1.auth, timetable_controller_1.entriesByTeacher);
t.get('/room/:id', auth_1.auth, timetable_controller_1.entriesByRoom);
t.get('/section/:name', auth_1.auth, timetable_controller_1.entriesBySection);
api.use('/timetable', activityLog_1.activityLogger, t);
exports.default = api;
