"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const userSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'teacher', 'student'], default: 'student' },
    teacher: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Teacher' }, // for role = teacher
    section: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Section' }, // for role = student
}, { timestamps: true });
exports.default = (0, mongoose_1.model)('User', userSchema);
