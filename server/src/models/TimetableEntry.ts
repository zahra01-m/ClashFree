import { Schema, model } from 'mongoose';

const entrySchema = new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  teacher: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
  day: { type: Number, min: 0, max: 4, required: true },
  startSlot: { type: Number, min: 0, max: 7, required: true },
  duration: { type: Number, enum: [1, 3], default: 1 },
});

export default model('TimetableEntry', entrySchema);
