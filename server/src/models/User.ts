import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'teacher', 'student'], default: 'student' },
  teacher: { type: Schema.Types.ObjectId, ref: 'Teacher' },  // for role = teacher
  section: { type: Schema.Types.ObjectId, ref: 'Section' },  // for role = student
}, { timestamps: true });

export default model('User', userSchema);
