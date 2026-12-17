
import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    documentType: {
      type: String,
      enum: [
        'institution_id',
        'government_id',
        'bonafide',
        'resume',
        'noc',
        'other'
      ],
      required: true
    },

    originalName: {
      type: String,
      required: true
    },

    storageFolder: { type: String, required: true, default: 'legacy' },

    storedName: {
      type: String,
      required: true
    },

    mimeType: {
      type: String,
      required: true
    },

    size: {
      type: Number,
      required: true
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },

    reviewComment: {
      type: String,
      default: ''
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

documentSchema.index({ uploadedBy: 1, documentType: 1 });

export default mongoose.model('Document', documentSchema);
