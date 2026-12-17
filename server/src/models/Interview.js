import mongoose from 'mongoose';

const evaluationPointSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 500 },
  maxMarks: { type: Number, min: 0, default: 5 },
  weight: { type: Number, min: 0, default: 1 },
  required: { type: Boolean, default: true },
  ratingScale: [{ type: String, trim: true, maxlength: 40 }]
}, { _id: true });

const questionCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: '', maxlength: 500 },
  active: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
questionCategorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
export const InterviewQuestionCategory = mongoose.model('InterviewQuestionCategory', questionCategorySchema);

const questionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 2000 },
  description: { type: String, default: '', maxlength: 5000 },
  industry: { type: String, default: '', trim: true, maxlength: 120 },
  degree: { type: String, default: '', trim: true, maxlength: 120 },
  course: { type: String, default: '', trim: true, maxlength: 120 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewQuestionCategory', required: true },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  questionType: { type: String, enum: ['text', 'practical', 'scenario', 'multiple_choice'], default: 'text' },
  options: [{ type: String, maxlength: 500 }],
  expectedAnswer: { type: String, default: '', maxlength: 5000 },
  evaluationInstructions: { type: String, default: '', maxlength: 3000 },
  maxMarks: { type: Number, min: 0, max: 1000, default: 10 },
  evaluationPoints: { type: [evaluationPointSchema], default: [] },
  active: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
  version: { type: Number, default: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
questionSchema.index({ active: 1, industry: 1, degree: 1, course: 1, displayOrder: 1 });
export const InterviewQuestion = mongoose.model('InterviewQuestion', questionSchema);

const questionSnapshotSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewQuestion' },
  version: { type: Number, default: 1 },
  title: { type: String, required: true },
  description: String,
  categoryName: String,
  questionType: String,
  maxMarks: { type: Number, default: 0 },
  evaluationInstructions: String,
  evaluationPoints: [{
    label: String,
    description: String,
    maxMarks: Number,
    weight: Number,
    required: Boolean,
    ratingScale: [String]
  }]
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'Intern', required: true, index: true },
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  industry: { type: String, default: '', trim: true },
  degree: { type: String, default: '', trim: true },
  course: { type: String, default: '', trim: true },
  startAt: { type: Date, required: true, index: true },
  endAt: { type: Date, required: true },
  timezone: { type: String, default: 'Asia/Kolkata' },
  mode: { type: String, enum: ['online', 'onsite', 'phone'], default: 'online' },
  meetingLink: { type: String, default: '', maxlength: 1000 },
  location: { type: String, default: '', maxlength: 500 },
  instructions: { type: String, default: '', maxlength: 5000 },
  internalNotes: { type: String, default: '', maxlength: 5000 },
  status: { type: String, enum: ['scheduled', 'confirmed', 'in_progress', 'completed', 'rescheduled', 'cancelled', 'absent'], default: 'scheduled', index: true },
  questions: { type: [questionSnapshotSchema], default: [] },
  rescheduleHistory: [{
    startAt: Date,
    endAt: Date,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    reason: { type: String, maxlength: 1000, default: '' }
  }],
  assessment: {
    responses: [{
      questionId: String,
      questionTitle: String,
      covered: { type: Boolean, default: false },
      score: { type: Number, min: 0, default: 0 },
      maxMarks: { type: Number, min: 0, default: 0 },
      observations: { type: String, maxlength: 3000, default: '' },
      pointScores: [{
        label: String,
        score: { type: Number, min: 0, default: 0 },
        maxMarks: { type: Number, min: 0, default: 0 },
        rating: String,
        comment: { type: String, maxlength: 1000, default: '' }
      }]
    }],
    communication: { type: Number, min: 0, max: 5 },
    technical: { type: Number, min: 0, max: 5 },
    industryKnowledge: { type: Number, min: 0, max: 5 },
    problemSolving: { type: Number, min: 0, max: 5 },
    professionalBehaviour: { type: Number, min: 0, max: 5 },
    overallPerformance: { type: Number, min: 0, max: 5 },
    strengths: { type: String, maxlength: 3000, default: '' },
    improvementAreas: { type: String, maxlength: 3000, default: '' },
    comments: { type: String, maxlength: 5000, default: '' },
    recommendation: { type: String, enum: ['highly_recommended', 'recommended', 'recommended_with_training', 'needs_improvement', 'not_recommended', ''], default: '' },
    totalScore: { type: Number, min: 0, default: 0 },
    maximumScore: { type: Number, min: 0, default: 0 },
    submittedAt: Date,
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

interviewSchema.index({ interviewer: 1, startAt: 1, endAt: 1 });
interviewSchema.index({ candidate: 1, startAt: 1, endAt: 1 });
export const Interview = mongoose.model('Interview', interviewSchema);
