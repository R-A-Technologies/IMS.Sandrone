
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global',
    unique: true
  },

  organizationName: {
    type: String,
    default: 'COMPASS CLOCK CONSULTANCY'
  },

  signatoryName: {
    type: String,
    default: 'Thameem Ansari K A'
  },

  designation: {
    type: String,
    default: 'Founder, Compass Clock Consultancy'
  },

  tagline: {
    type: String,
    default: 'HR Interventions | Training & Development | Recruitment | Technology Solutions'
  },

  address: {
    type: String,
    default: '#2, Ground Floor, Narayanasamy 2nd Street,\nNedunchezian Salai, Sholinganallur,\nChennai – 600119.'
  },

  logoUrl: {
    type: String,
    default: ''
  },

  signatureUrl: {
    type: String,
    default: ''
  },

  letterTitle: {
    type: String,
    default: 'INTERNSHIP APPROVAL LETTER'
  },

  subject: {
    type: String,
    default: 'Approval and Confirmation of Internship'
  },

  referencePrefix: {
    type: String,
    default: 'CCC-HR'
  },

  bodyTemplate: {
    type: String,
    default: `With reference to your request for undertaking an internship with {{organizationName}}, we are pleased to inform you that your application has been accepted and your internship is hereby approved.

You are permitted to undertake an industry-oriented internship programme between the dates agreed upon by your college and our organization.

During this period, you will have opportunities to gain practical exposure, develop technical competencies, and work on relevant assignments and projects in your chosen domain, subject to project requirements and organizational guidelines.

You are expected to maintain professional conduct, adhere to organizational policies, maintain confidentiality of information, and demonstrate commitment towards the successful completion of the assigned internship activities.

We look forward to having you as part of our internship programme and wish you a productive and enriching learning experience.

We wish you all the very best!`
  }
}, { timestamps: true });

export default mongoose.model('LetterSettings', schema);
