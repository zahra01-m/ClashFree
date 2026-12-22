import { Schema, model } from 'mongoose';

const roomSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  capacity: { type: Number, required: true, min: 1 },
  type: { type: String, enum: ['lecture', 'lab'], default: 'lecture' },
});

export default model('Room', roomSchema);
