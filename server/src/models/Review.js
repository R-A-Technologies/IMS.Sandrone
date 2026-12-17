
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  intern: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Intern',
    required: true,
    index: true
  },

  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  period: {
    type: String,
    default: 'Monthly review'
  },

  periodStart: Date,
  periodEnd: Date,

  scores: {
    technical: { type: Number, min: 0, max: 5, default: 3 },
    communication: { type: Number, min: 0, max: 5, default: 3 },
    teamwork: { type: Number, min: 0, max: 5, default: 3 },
    punctuality: { type: Number, min: 0, max: 5, default: 3 },
    initiative: { type: Number, min: 0, max: 5, default: 3 }
  },

  feedback: {
    type: String,
    maxlength: 3000
  },

  status: {
    type: String,
    enum: ['draft', 'submitted', 'approved'],
    default: 'draft'
  }

}, { timestamps: true });

schema.index({ intern: 1, createdAt: -1 });
schema.index({ reviewer: 1, status: 1 });

export default mongoose.model('Review', schema);
