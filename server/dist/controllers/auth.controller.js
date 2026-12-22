"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const crud_1 = require("./crud");
const sign = (id, role) => jsonwebtoken_1.default.sign({ id, role }, process.env.JWT_SECRET ?? '', { expiresIn: '7d' });
exports.register = (0, crud_1.wrap)(async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || password.length < 6)
        return void res.status(400).json({ message: 'name, email and a password of 6+ characters are required' });
    if (await User_1.default.findOne({ email: String(email).toLowerCase() }))
        return void res.status(400).json({ message: 'Email already registered' });
    // Admin accounts are never created through the public API (use the seed script)
    const safeRole = role === 'teacher' ? 'teacher' : 'student';
    const user = await User_1.default.create({ name, email, password: await bcryptjs_1.default.hash(password, 10), role: safeRole });
    res.status(201).json({ token: sign(String(user._id), user.role), user: { id: user._id, name, email, role: user.role } });
});
exports.login = (0, crud_1.wrap)(async (req, res) => {
    const { email, password } = req.body;
    const user = await User_1.default.findOne({ email: String(email ?? '').toLowerCase() });
    if (!user || !(await bcryptjs_1.default.compare(String(password ?? ''), user.password)))
        return void res.status(401).json({ message: 'Wrong email or password' });
    res.json({ token: sign(String(user._id), user.role), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});
