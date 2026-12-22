"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const courseSchema = new mongoose_1.Schema({
    code: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    creditHours: { type: Number, required: true, min: 1, max: 6 },
    type: { type: String, enum: ['theory', 'lab'], default: 'theory' },
    teacher: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    section: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Section', required: true },
});
exports.default = (0, mongoose_1.model)('Course', courseSchema);
