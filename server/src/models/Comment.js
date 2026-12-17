import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  intern: { type: mongoose.Schema.Types.ObjectId, ref: 'Intern', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, maxlength: 3000 },
  visibility: { type: String, enum: ['shared', 'admin'], default: 'shared' }
}, { timestamps: true });
export default mongoose.model('Comment', schema);
