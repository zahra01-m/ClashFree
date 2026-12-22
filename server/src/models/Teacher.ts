import { Schema, model } from 'mongoose';

const teacherSchema = new Schema({
  name: { type: String, required: true, trim: true },
  department: { type: String, trim: true },
  availableDays: { type: [Number], default: [0, 1, 2, 3, 4] }, // 0 = Mon ... 4 = Fri
  maxLecturesPerDay: { type: Number, default: 4, min: 1 },
});

export default model('Teacher', teacherSchema);
