import { Router } from 'express';
import { auth } from '../middleware/auth';
import { allowRoles } from '../middleware/role';
import { crud, Hooks } from '../controllers/crud';
import { login, register } from '../controllers/auth.controller';
import {
  checkMove, entriesByRoom, entriesBySection, entriesByTeacher, entriesMine,
  generateTimetable, saveMovedEntry,
} from '../controllers/timetable.controller';
import { dashboardStats } from '../controllers/dashboard.controller';
import { changePassword, createUser, getUser, listUsers, removeUser, updateUser } from '../controllers/users.controller';
import { activity, health, systemStatus } from '../controllers/system.controller';
import { activityLogger } from '../services/activityLog';
import { docsHtml, spec } from '../docs/openapi';
import { rateLimit, securityHeaders } from '../middleware/security';
import {
  checkMoveSchema, courseSchema, roomSchema, saveMoveSchema, sectionSchema, teacherSchema, validate, type Schema,
} from '../middleware/validate';
import Teacher from '../models/Teacher';
import Room from '../models/Room';
import Section from '../models/Section';
import Course from '../models/Course';
import TimetableEntry from '../models/TimetableEntry';
import User from '../models/User';

const api = Router();
api.use(securityHeaders);

// --- API documentation (Swagger UI) ---
api.get('/openapi.json', (_req, res) => { res.json(spec); });
api.get('/docs', (_req, res) => { res.type('html').send(docsHtml); });

// --- limits on password guessing and spam sign-ups ---
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many login attempts. Please wait a few minutes and try again.' });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: 'Too many sign-ups from this address. Please try again later.' });

// --- health / system status ---
api.get('/health', health);                                          // public, for Render
api.get('/system/status', auth, allowRoles('admin'), systemStatus);  // Core API -> Scheduler API check
api.get('/system/activity', auth, allowRoles('admin'), activity);    // recent timetable calls

// --- auth (public) ---
api.post('/auth/register', registerLimit, register);
api.post('/auth/login', loginLimit, login);

// --- CRUD for admin ---
const crudRoutes = (path: string, model: any, populate: string, hooks: Hooks, schema: Schema) => {
  const c = crud(model, populate, hooks);
  const r = Router();
  r.use(auth, allowRoles('admin'));
  r.get('/', c.list); r.get('/:id', c.get); r.post('/', validate(schema, 'create'), c.create);
  r.put('/:id', validate(schema, 'update'), c.update); r.delete('/:id', c.remove);
  api.use(path, r);
};

// Protect data that other records depend on
crudRoutes('/teachers', Teacher, '', {
  canDelete: async (id) => (await Course.exists({ teacher: id }))
    ? 'This teacher is assigned to courses. Delete or reassign those courses first.' : null,
  afterDelete: async (id) => { await User.updateMany({ teacher: id }, { $unset: { teacher: 1 } }); },
}, teacherSchema);
crudRoutes('/rooms', Room, '', {
  canDelete: async (id) => (await TimetableEntry.exists({ room: id }))
    ? 'This room is used in the current timetable. Regenerate the timetable without it first.' : null,
}, roomSchema);
crudRoutes('/sections', Section, '', {
  canDelete: async (id) => (await Course.exists({ section: id }))
    ? 'This section has courses. Delete those courses first.' : null,
  afterDelete: async (id) => { await User.updateMany({ section: id }, { $unset: { section: 1 } }); },
}, sectionSchema);
crudRoutes('/courses', Course, 'teacher section', {
  afterDelete: async (id) => { await TimetableEntry.deleteMany({ course: id }); }, // remove its placed classes
}, courseSchema);

// --- users (admin creates teacher / student accounts and links them) ---
const u = Router();
u.use(auth, allowRoles('admin'));
u.get('/', listUsers); u.get('/:id', getUser); u.post('/', createUser);
u.put('/:id', updateUser); u.delete('/:id', removeUser);
api.use('/users', u);

// --- dashboard ---
api.get('/dashboard/stats', auth, allowRoles('admin'), dashboardStats);

// --- account (any logged-in user) ---
api.put('/account/password', auth, changePassword);

// --- timetable ---
const t = Router();
t.post('/generate', auth, allowRoles('admin'), generateTimetable);
t.post('/check', auth, allowRoles('admin'), validate(checkMoveSchema), checkMove);
t.put('/entry/:id', auth, allowRoles('admin'), validate(saveMoveSchema), saveMovedEntry);
t.get('/me', auth, entriesMine);                       // must stay above the :param routes
t.get('/teacher/:id', auth, entriesByTeacher);
t.get('/room/:id', auth, entriesByRoom);
t.get('/section/:name', auth, entriesBySection);
api.use('/timetable', activityLogger, t);

export default api;
