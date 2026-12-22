"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const sectionSchema = new mongoose_1.Schema({
    name: { type: String, required: true, unique: true, trim: true }, // e.g. BSCS-7A
    strength: { type: Number, required: true, min: 1 },
});
exports.default = (0, mongoose_1.model)('Section', sectionSchema);
