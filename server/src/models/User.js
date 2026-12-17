import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'intern', 'supervisor', 'company', 'interviewer'], default: 'intern' },
  active: { type: Boolean, default: true },
  designation: { type: String, trim: true, maxlength: 160, default: '' },
  department: { type: String, trim: true, maxlength: 160, default: '' },
  industryExpertise: { type: [String], default: [] },
  technicalExpertise: { type: [String], default: [] }
}, { timestamps: true });
export default mongoose.model('User', userSchema);
