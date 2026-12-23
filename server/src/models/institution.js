import mongoose from 'mongoose';

const institutionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  normalizedName: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['pending', 'listed', 'unlisted'],
    default: 'pending',
    index: true
  }
}, { timestamps: true });

export default mongoose.model('Institution', institutionSchema);