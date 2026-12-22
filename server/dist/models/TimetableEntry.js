"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const entrySchema = new mongoose_1.Schema({
    course: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Course', required: true },
    teacher: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    room: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Room', required: true },
    section: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Section', required: true },
    day: { type: Number, min: 0, max: 4, required: true },
    startSlot: { type: Number, min: 0, max: 7, required: true },
    duration: { type: Number, enum: [1, 3], default: 1 },
});
exports.default = (0, mongoose_1.model)('TimetableEntry', entrySchema);
