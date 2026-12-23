  import mongoose from 'mongoose';
const internSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  fullName: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: String, college: String, department: String, course: String,
  applicationCode: { type: String, unique: true, sparse: true, immutable: true },
  industry: { type: String, index: true }, profilePhotoUrl: String, voiceIntroUrl: String, projects: [{ name: String, description: String, url: String }],
  skills: [String], portfolio: String, resumeUrl: String,
  startDate: Date, endDate: Date, supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'active', 'completed'], default: 'pending' },
  applicationNote: String, adminNote: String
}, { timestamps: true });
export default mongoose.model('Intern', internSchema);
