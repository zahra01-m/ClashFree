"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.docsHtml = exports.spec = void 0;
const bearer = [{ bearerAuth: [] }];
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const body = (schema) => ({ required: true, content: { 'application/json': { schema } } });
const reply = (description, schema) => schema ? { description, content: { 'application/json': { schema } } } : { description };
const errors = (...codes) => {
    const text = {
        400: 'Validation failed', 401: 'Missing or invalid token', 403: 'Role not allowed', 404: 'Not found',
        409: 'Blocked, other data depends on it', 422: 'Scheduler could not place every session',
        429: 'Too many requests', 503: 'Scheduler service is unavailable',
    };
    return Object.fromEntries(codes.map((c) => [String(c), { description: text[c], content: { 'application/json': { schema: ref('Error') } } }]));
};
/** Adds the five standard CRUD operations of one resource. */
function crud(paths, path, tag, schema, input) {
    const id = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
    paths[path] = {
        get: { tags: [tag], summary: `List all ${tag.toLowerCase()}`, security: bearer, responses: { 200: reply('OK', { type: 'array', items: ref(schema) }), ...errors(401, 403) } },
        post: { tags: [tag], summary: `Create`, security: bearer, requestBody: body(ref(input)), responses: { 201: reply('Created', ref(schema)), ...errors(400, 401, 403) } },
    };
    paths[`${path}/{id}`] = {
        get: { tags: [tag], summary: 'Get one', security: bearer, parameters: [id], responses: { 200: reply('OK', ref(schema)), ...errors(401, 403, 404) } },
        put: { tags: [tag], summary: 'Update', security: bearer, parameters: [id], requestBody: body(ref(input)), responses: { 200: reply('Updated', ref(schema)), ...errors(400, 401, 403, 404) } },
        delete: { tags: [tag], summary: 'Delete (refused while other data depends on it)', security: bearer, parameters: [id], responses: { 200: reply('Deleted'), ...errors(401, 403, 404, 409) } },
    };
}
const paths = {
    '/health': { get: { tags: ['System'], summary: 'Health check (used by Render)', responses: { 200: reply('Service is alive') } } },
    '/system/status': { get: { tags: ['System'], summary: 'Core API pings the Scheduler API (reachability and service key)', security: bearer, responses: { 200: reply('Status of both services'), ...errors(401, 403) } } },
    '/system/activity': { get: { tags: ['System'], summary: 'Most recent timetable calls handled by the Core API', security: bearer, responses: { 200: reply('List of calls'), ...errors(401, 403) } } },
    '/dashboard/stats': { get: { tags: ['System'], summary: 'Counts and chart data for the dashboard', security: bearer, responses: { 200: reply('Statistics'), ...errors(401, 403) } } },
    '/auth/register': { post: { tags: ['Auth'], summary: 'Sign up as student or teacher (never admin)', requestBody: body(ref('RegisterBody')), responses: { 201: reply('Account created, JWT returned', ref('AuthResponse')), ...errors(400, 429) } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Log in and receive a JWT (limited to 30 tries per 15 minutes)', requestBody: body(ref('LoginBody')), responses: { 200: reply('JWT returned', ref('AuthResponse')), ...errors(401, 429) } } },
    '/account/password': { put: { tags: ['Auth'], summary: 'Change your own password', security: bearer, requestBody: body({ type: 'object', required: ['currentPassword', 'newPassword'], properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string', minLength: 6 } } }), responses: { 200: reply('Password changed'), ...errors(400, 401) } } },
    '/timetable/generate': { post: { tags: ['Timetable'], summary: 'Load data, call the Scheduler API /generate, replace all entries', security: bearer, responses: { 201: reply('Timetable created', ref('GenerateResult')), ...errors(401, 403, 422, 503) } } },
    '/timetable/check': { post: { tags: ['Timetable'], summary: 'Ask the Scheduler API whether a move is allowed', security: bearer, requestBody: body(ref('MoveBody')), responses: { 200: reply('Verdict', ref('CheckResult')), ...errors(400, 401, 403, 503) } } },
    '/timetable/entry/{id}': { put: { tags: ['Timetable'], summary: 'Save a move. The server re-checks it first, so a clash is refused', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: body(ref('MoveBody')), responses: { 200: reply('Saved', ref('TimetableEntry')), ...errors(400, 401, 403, 404, 409, 503) } } },
    '/timetable/me': { get: { tags: ['Timetable'], summary: 'Timetable of the logged-in teacher or student', security: bearer, responses: { 200: reply('Entries', { type: 'array', items: ref('TimetableEntry') }), ...errors(401) } } },
    '/timetable/teacher/{id}': { get: { tags: ['Timetable'], summary: 'Timetable of one teacher', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: reply('Entries', { type: 'array', items: ref('TimetableEntry') }), ...errors(401) } } },
    '/timetable/room/{id}': { get: { tags: ['Timetable'], summary: 'Timetable of one room', security: bearer, parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: reply('Entries', { type: 'array', items: ref('TimetableEntry') }), ...errors(401) } } },
    '/timetable/section/{name}': { get: { tags: ['Timetable'], summary: 'Timetable of one section, for example BSCS-7A', security: bearer, parameters: [{ name: 'name', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: reply('Entries', { type: 'array', items: ref('TimetableEntry') }), ...errors(401) } } },
};
crud(paths, '/teachers', 'Teachers', 'Teacher', 'TeacherInput');
crud(paths, '/rooms', 'Rooms', 'Room', 'RoomInput');
crud(paths, '/sections', 'Sections', 'Section', 'SectionInput');
crud(paths, '/courses', 'Courses', 'Course', 'CourseInput');
crud(paths, '/users', 'Users', 'User', 'UserInput');
const num = (min, max) => ({ type: 'integer', minimum: min, maximum: max });
const objectId = { type: 'string', pattern: '^[a-f0-9]{24}$' };
exports.spec = {
    openapi: '3.0.3',
    info: {
        title: 'ClashFree Core API',
        version: '1.0.0',
        description: 'REST API of ClashFree. The Core API handles users, JWT and MongoDB, and calls the separate Scheduler API (backtracking generator and clash checker) over HTTP with a shared service key. Click Authorize and paste the token from /auth/login.',
    },
    servers: [{ url: '/api' }],
    tags: ['Auth', 'Teachers', 'Rooms', 'Sections', 'Courses', 'Users', 'Timetable', 'System'].map((name) => ({ name })),
    paths,
    components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
        schemas: {
            Error: { type: 'object', properties: { message: { type: 'string' }, errors: { type: 'array', items: { type: 'string' } } } },
            LoginBody: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', example: 'admin@clashfree.com' }, password: { type: 'string', example: 'admin123' } } },
            RegisterBody: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 6 }, role: { type: 'string', enum: ['student', 'teacher'] } } },
            AuthResponse: { type: 'object', properties: { token: { type: 'string' }, user: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: ['admin', 'teacher', 'student'] } } } } },
            TeacherInput: { type: 'object', required: ['name', 'maxLecturesPerDay'], properties: { name: { type: 'string' }, department: { type: 'string' }, availableDays: { type: 'array', items: num(0, 4), example: [0, 1, 2, 3, 4] }, maxLecturesPerDay: num(1, 8) } },
            Teacher: { allOf: [{ type: 'object', properties: { _id: objectId } }, { $ref: '#/components/schemas/TeacherInput' }] },
            RoomInput: { type: 'object', required: ['name', 'capacity'], properties: { name: { type: 'string' }, capacity: num(1, 1000), type: { type: 'string', enum: ['lecture', 'lab'] } } },
            Room: { allOf: [{ type: 'object', properties: { _id: objectId } }, { $ref: '#/components/schemas/RoomInput' }] },
            SectionInput: { type: 'object', required: ['name', 'strength'], properties: { name: { type: 'string', example: 'BSCS-7A' }, strength: num(1, 500) } },
            Section: { allOf: [{ type: 'object', properties: { _id: objectId } }, { $ref: '#/components/schemas/SectionInput' }] },
            CourseInput: { type: 'object', required: ['code', 'title', 'creditHours', 'teacher', 'section'], properties: { code: { type: 'string' }, title: { type: 'string' }, creditHours: num(1, 6), type: { type: 'string', enum: ['theory', 'lab'] }, teacher: objectId, section: objectId } },
            Course: { allOf: [{ type: 'object', properties: { _id: objectId } }, { $ref: '#/components/schemas/CourseInput' }] },
            UserInput: { type: 'object', required: ['name', 'email'], properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 6 }, role: { type: 'string', enum: ['admin', 'teacher', 'student'] }, teacher: objectId, section: objectId } },
            User: { type: 'object', properties: { _id: objectId, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string' }, teacher: objectId, section: objectId } },
            MoveBody: { type: 'object', required: ['day', 'startSlot'], properties: { entryId: objectId, day: num(0, 4), startSlot: num(0, 7) } },
            CheckResult: { type: 'object', properties: { valid: { type: 'boolean' }, reason: { type: 'string', example: 'Dr. Ali is already teaching then' } } },
            GenerateResult: { type: 'object', properties: { message: { type: 'string' }, count: { type: 'integer' } } },
            TimetableEntry: { type: 'object', properties: { _id: objectId, course: { type: 'object' }, teacher: { type: 'object' }, room: { type: 'object' }, section: { type: 'object' }, day: num(0, 4), startSlot: num(0, 7), duration: { type: 'integer', enum: [1, 3] } } },
        },
    },
};
/** The /api/docs page: Swagger UI loaded from a CDN, reading /api/openapi.json */
exports.docsHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ClashFree API docs</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>window.onload = function () { SwaggerUIBundle({ url: 'openapi.json', dom_id: '#ui', deepLinking: true, persistAuthorization: true }); };</script>
</body></html>`;
