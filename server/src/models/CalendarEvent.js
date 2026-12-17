import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: '', maxlength: 5000 },
  eventType: { type: String, default: 'general', trim: true, maxlength: 80 },
  startAt: { type: Date, required: true, index: true },
  endAt: { type: Date, required: true },
  timezone: { type: String, default: 'Asia/Kolkata' },
  location: { type: String, default: '', maxlength: 500 },
  meetingLink: { type: String, default: '', maxlength: 1000 },
  instructions: { type: String, default: '', maxlength: 5000 },
  priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
  visibility: { type: String, enum: ['assigned', 'workspace'], default: 'assigned' },
  assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  assignedInterns: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Intern' }],
  status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

schema.index({ assignedUsers: 1, startAt: 1 });
schema.index({ assignedInterns: 1, startAt: 1 });
export default mongoose.model('CalendarEvent', schema);
