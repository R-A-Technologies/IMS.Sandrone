
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  intern: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Intern',
    required: true,
    unique: true
  },

  letterNo: {
    type: String,
    required: true,
    unique: true
  },

  title: {
    type: String,
    default: 'INTERNSHIP APPROVAL LETTER'
  },

  subject: {
    type: String,
    default: ''
  },

  body: {
    type: String,
    required: true
  },

  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  issuedAt: {
    type: Date,
    default: Date.now
  },

  branding: {
    organizationName: String,
    signatoryName: String,
    designation: String,
    tagline: String,
    address: String,
    logoUrl: String,
    signatureUrl: String
  },

  internSnapshot: {
    fullName: String,
    registerNumber: String,
    qualification: String,
    college: String
  }
}, { timestamps: true });

export default mongoose.model('Letter', schema);
