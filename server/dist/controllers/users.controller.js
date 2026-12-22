"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePassword = exports.removeUser = exports.updateUser = exports.createUser = exports.getUser = exports.listUsers = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const crud_1 = require("./crud");
const ROLES = ['admin', 'teacher', 'student'];
const meId = (req) => String(req.user?.id ?? req.userId ?? '');
/** A teacher account links to a Teacher, a student account to a Section, an admin to neither. */
function linkFields(role, teacher, section) {
    const set = {};
    const unset = {};
    if (role === 'teacher') {
        if (teacher)
            set.teacher = teacher;
        unset.section = 1;
    }
    else if (role === 'student') {
        if (section)
            set.section = section;
        unset.teacher = 1;
    }
    else {
        unset.teacher = 1;
        unset.section = 1;
    }
    return { set, unset };
}
const clean = (u) => { const o = u.toObject ? u.toObject() : u; delete o.password; return o; };
exports.listUsers = (0, crud_1.wrap)(async (_req, res) => {
    res.json(await User_1.default.find().select('-password').populate('teacher section').sort({ _id: 1 }).lean());
});
exports.getUser = (0, crud_1.wrap)(async (req, res) => {
    const u = await User_1.default.findById(req.params.id).select('-password').populate('teacher section').lean();
    if (!u)
        return void res.status(404).json({ message: 'Not found' });
    res.json(u);
});
exports.createUser = (0, crud_1.wrap)(async (req, res) => {
    const { name, email, password, role = 'student', teacher, section } = req.body;
    if (!name || !email || !password || String(password).length < 6)
        return void res.status(400).json({ message: 'name, email and a password of 6+ characters are required' });
    if (!ROLES.includes(role))
        return void res.status(400).json({ message: 'Invalid role' });
    if (await User_1.default.findOne({ email: String(email).toLowerCase() }))
        return void res.status(400).json({ message: 'Email already registered' });
    const { set } = linkFields(role, teacher, section);
    const user = await User_1.default.create({ name, email, role, password: await bcryptjs_1.default.hash(String(password), 10), ...set });
    res.status(201).json(clean(user));
});
exports.updateUser = (0, crud_1.wrap)(async (req, res) => {
    const id = req.params.id;
    const existing = await User_1.default.findById(id);
    if (!existing)
        return void res.status(404).json({ message: 'Not found' });
    const { name, email, password, role = existing.role, teacher, section } = req.body;
    if (!ROLES.includes(role))
        return void res.status(400).json({ message: 'Invalid role' });
    if (id === meId(req) && role !== 'admin')
        return void res.status(400).json({ message: 'You cannot remove your own admin role.' });
    if (email) {
        const other = await User_1.default.findOne({ email: String(email).toLowerCase(), _id: { $ne: id } });
        if (other)
            return void res.status(400).json({ message: 'Email already registered' });
    }
    if (password && String(password).length < 6)
        return void res.status(400).json({ message: 'Password must be 6+ characters' });
    const { set, unset } = linkFields(role, teacher, section);
    const $set = { ...set, role };
    if (name)
        $set.name = name;
    if (email)
        $set.email = String(email).toLowerCase();
    if (password)
        $set.password = await bcryptjs_1.default.hash(String(password), 10);
    const user = await User_1.default.findByIdAndUpdate(id, { $set, $unset: unset }, { new: true, runValidators: true })
        .select('-password').populate('teacher section');
    res.json(user);
});
exports.removeUser = (0, crud_1.wrap)(async (req, res) => {
    const id = req.params.id;
    if (id === meId(req))
        return void res.status(409).json({ message: 'You cannot delete your own account.' });
    const target = await User_1.default.findById(id);
    if (!target)
        return void res.status(404).json({ message: 'Not found' });
    if (target.role === 'admin' && (await User_1.default.countDocuments({ role: 'admin' })) <= 1)
        return void res.status(409).json({ message: 'This is the last admin account and cannot be deleted.' });
    await target.deleteOne();
    res.json({ message: 'Deleted' });
});
/** PUT /api/account/password - any logged-in user changes their own password. */
exports.changePassword = (0, crud_1.wrap)(async (req, res) => {
    let id = '';
    try {
        const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
        id = String(jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET ?? '').id);
    }
    catch {
        return void res.status(401).json({ message: 'Please log in again.' });
    }
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6)
        return void res.status(400).json({ message: 'Current password and a new password of 6+ characters are required' });
    const user = await User_1.default.findById(id);
    // 400 (not 401) so the client does not treat a typo as an expired login
    if (!user || !(await bcryptjs_1.default.compare(String(currentPassword), user.password)))
        return void res.status(400).json({ message: 'Current password is wrong' });
    user.password = await bcryptjs_1.default.hash(String(newPassword), 10);
    await user.save();
    res.json({ message: 'Password changed' });
});
