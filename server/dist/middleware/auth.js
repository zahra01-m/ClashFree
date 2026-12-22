"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auth = auth;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
function auth(req, res, next) {
    const header = req.header('Authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token)
        return res.status(401).json({ message: 'Login required' });
    try {
        req.user = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET ?? '');
        next();
    }
    catch {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
}
