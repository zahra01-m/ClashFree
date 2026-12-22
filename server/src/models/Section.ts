import { Schema, model } from 'mongoose';

const sectionSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true }, // e.g. BSCS-7A
  strength: { type: Number, required: true, min: 1 },
});

export default model('Section', sectionSchema);
