"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const teacherSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    department: { type: String, trim: true },
    availableDays: { type: [Number], default: [0, 1, 2, 3, 4] }, // 0 = Mon ... 4 = Fri
    maxLecturesPerDay: { type: Number, default: 4, min: 1 },
});
exports.default = (0, mongoose_1.model)('Teacher', teacherSchema);
