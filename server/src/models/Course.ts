import { Schema, model } from 'mongoose';

const courseSchema = new Schema({
  code: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  creditHours: { type: Number, required: true, min: 1, max: 6 },
  type: { type: String, enum: ['theory', 'lab'], default: 'theory' },
  teacher: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
  section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
});

export default model('Course', courseSchema);
