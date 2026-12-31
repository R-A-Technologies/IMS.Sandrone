import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Intern from '../models/Intern.js';
import { protect, allow } from '../middleware/auth.js';
import { Notification, ActivityLog } from '../models/Platform.js';
import { Interview, InterviewQuestion, InterviewQuestionCategory } from '../models/Interview.js';
import { sendSystemEmail } from '../utils/mailer.js';

// Newly added imports
import InterviewAvailability from '../models/InterviewAvailability.js';

import {
  SLOT_DURATION,
  matchInterviewSlot,
  withInterviewSchedulingLock
} from '../services/interviewScheduler.js';


const router = Router();
router.use(protect);
const DAY = 24 * 60 * 60 * 1000;
const idOk = value => mongoose.isValidObjectId(value);
const asDate = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const isMentor = user => user?.role === 'supervisor';

async function notify(recipient, title, message, sender) {
  if (!recipient) return;
  await Notification.create({ recipient, sender, type: 'system', title, message, expiresAt: new Date(Date.now() + 7 * DAY) });
}
async function audit(actor, action, detail) {
  await ActivityLog.create({ actor, action, detail: String(detail || '').slice(0, 1000) });
}
async function safeEmail(to, subject, text) {
  if (!to) return;
  try { await sendSystemEmail({ to, subject, text }); }
  catch (error) { console.warn(`Interview email was not sent (${error.message || 'SMTP unavailable'}).`); }
}
function redactInterviewForRole(value, user) {
  if (!value) return value;
  const row = typeof value.toObject === 'function' ? value.toObject() : { ...value };
  if (user.role !== 'admin') delete row.internalNotes;
  if (user.role === 'intern') { delete row.assessment; delete row.questions; delete row.rescheduleHistory; }
  return row;
}
function populateInterview(query) {
  return query
    .populate({ path: 'candidate', select: 'fullName email phone college department course industry status user', populate: { path: 'user', select: 'name email' } })
    .populate('interviewer', 'name email role designation department industryExpertise technicalExpertise active')
    .populate('createdBy', 'name role');
}
async function visibleInterviewFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'interviewer') return { interviewer: user._id };
  if (user.role === 'intern') {
    const intern = await Intern.findOne({ user: user._id }).select('_id');
    return { candidate: intern?._id || null };
  }
  if (isMentor(user)) {
    const ids = await Intern.find({ supervisor: user._id }).distinct('_id');
    return { candidate: { $in: ids } };
  }
  return null;
}
async function mentorCanManage(user, internId) {
  if (!isMentor(user)) return true;
  return Boolean(await Intern.exists({ _id: internId, supervisor: user._id }));
}
async function hasConflict({
  interviewerId,
  candidateId,
  startAt,
  endAt,
  excludeId,
  session
}) {
  const window = {
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
    status: { $nin: ['cancelled'] }
  };

  const exclude = excludeId
    ? { _id: { $ne: excludeId } }
    : {};

  const interviewerQuery = Interview.exists({
    ...window,
    interviewer: interviewerId,
    ...exclude
  });

  const candidateQuery = Interview.exists({
    ...window,
    candidate: candidateId,
    ...exclude
  });

  if (session) {
    interviewerQuery.session(session);
    candidateQuery.session(session);
  }

  const interviewerConflict = await interviewerQuery;
  const candidateConflict = await candidateQuery;

  return {
    interviewerConflict: Boolean(interviewerConflict),
    candidateConflict: Boolean(candidateConflict)
  };
}

function validTimezone(value) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: value || 'Asia/Kolkata' }); return true; }
  catch { return false; }
}
function validateUrl(value) {
  if (!value) return true;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol); }
  catch { return false; }
}

// Interviewer accounts use the existing authentication system and User collection.
router.get('/interviewers', allow('admin', 'supervisor'), async (_req, res) => {
  const users = await User.find({ role: 'interviewer' }).select('-password').sort({ name: 1 }).lean();
  res.json(users);
});
router.post('/interviewers', allow('admin'), async (req, res) => {
  const { name, email, password, designation = '', department = '', industryExpertise = [], technicalExpertise = [] } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 12) {
    return res.status(400).json({ message: 'Name, email and a password with at least 12 characters are required.' });
  }
  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized })) return res.status(409).json({ message: 'An account with this email already exists.' });
  const user = await User.create({ name: name.trim(), email: normalized, password: await bcrypt.hash(password, 12), role: 'interviewer', active: true, designation, department, industryExpertise: Array.isArray(industryExpertise) ? industryExpertise.slice(0, 30) : [], technicalExpertise: Array.isArray(technicalExpertise) ? technicalExpertise.slice(0, 50) : [] });
  await audit(req.user._id, 'interviewer_created', `${user.name} (${user.email})`);
  res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role, active: user.active });
});
router.patch('/interviewers/:id', allow('admin'), async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const user = await User.findOne({ _id: req.params.id, role: 'interviewer' });
  if (!user) return res.sendStatus(404);
  for (const key of ['name', 'designation', 'department']) if (typeof req.body[key] === 'string') user[key] = req.body[key].trim().slice(0, 160);
  if (typeof req.body.active === 'boolean') user.active = req.body.active;
  if (Array.isArray(req.body.industryExpertise)) user.industryExpertise = req.body.industryExpertise.slice(0, 30);
  if (Array.isArray(req.body.technicalExpertise)) user.technicalExpertise = req.body.technicalExpertise.slice(0, 50);
  await user.save();
  await audit(req.user._id, 'interviewer_updated', `${user.name} (${user._id})`);
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role, active: user.active, designation: user.designation, department: user.department, industryExpertise: user.industryExpertise, technicalExpertise: user.technicalExpertise });
});

// Admin-controlled question categories and question bank. Assessments keep immutable snapshots.
router.get('/categories', allow('admin', 'interviewer', 'supervisor'), async (_req, res) => {
  res.json(await InterviewQuestionCategory.find().sort({ displayOrder: 1, name: 1 }).lean());
});
router.post('/categories', allow('admin'), async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'Category name is required.' });
  try {
    const category = await InterviewQuestionCategory.create({ name, description: String(req.body.description || '').slice(0, 500), displayOrder: Number(req.body.displayOrder) || 0, createdBy: req.user._id });
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This category already exists.' });
    throw error;
  }
});
router.patch('/categories/:id', allow('admin'), async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const category = await InterviewQuestionCategory.findById(req.params.id);
  if (!category) return res.sendStatus(404);
  if (typeof req.body.name === 'string' && req.body.name.trim()) category.name = req.body.name.trim();
  if (typeof req.body.description === 'string') category.description = req.body.description.slice(0, 500);
  if (typeof req.body.active === 'boolean') category.active = req.body.active;
  if (Number.isFinite(Number(req.body.displayOrder))) category.displayOrder = Number(req.body.displayOrder);
  await category.save();
  res.json(category);
});
router.get('/questions', allow('admin', 'interviewer', 'supervisor'), async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { active: true };
  if (req.query.industry) filter.$or = [{ industry: '' }, { industry: new RegExp(`^${String(req.query.industry).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }];
  if (req.query.degree) filter.degree = { $in: ['', req.query.degree] };
  if (req.query.course) filter.course = { $in: ['', req.query.course] };
  if (req.query.category && idOk(req.query.category)) filter.category = req.query.category;
  res.json(await InterviewQuestion.find(filter).populate('category', 'name').sort({ displayOrder: 1, createdAt: -1 }).lean());
});
router.post('/questions', allow('admin'), async (req, res) => {
  const body = req.body;
  if (!body.title?.trim() || !idOk(body.category)) return res.status(400).json({ message: 'Question title and valid category are required.' });
  const category = await InterviewQuestionCategory.findOne({ _id: body.category, active: true });
  if (!category) return res.status(400).json({ message: 'Select an active question category.' });
  const options = Array.isArray(body.options) ? body.options.map(value => String(value).trim()).filter(Boolean).slice(0, 50) : [];
  if (body.questionType === 'multiple_choice' && options.length < 2) return res.status(400).json({ message: 'Multiple-choice questions require at least two options.' });
  const evaluationPoints = Array.isArray(body.evaluationPoints) ? body.evaluationPoints.slice(0, 100).map(point => ({
    label: String(point.label || '').trim().slice(0, 120), description: String(point.description || '').slice(0, 500),
    maxMarks: Math.max(0, Math.min(1000, Number(point.maxMarks) || 0)), weight: Math.max(0, Math.min(100, Number(point.weight) || 1)),
    required: point.required !== false, ratingScale: Array.isArray(point.ratingScale) ? point.ratingScale.map(value => String(value).slice(0, 40)).slice(0, 10) : []
  })).filter(point => point.label) : [];
  const question = await InterviewQuestion.create({
    title: body.title.trim(), description: String(body.description || ''), industry: String(body.industry || ''),
    degree: String(body.degree || ''), course: String(body.course || ''), category: body.category,
    difficulty: ['beginner', 'intermediate', 'advanced'].includes(body.difficulty) ? body.difficulty : 'beginner',
    questionType: ['text', 'practical', 'scenario', 'multiple_choice'].includes(body.questionType) ? body.questionType : 'text',
    options, expectedAnswer: String(body.expectedAnswer || ''), evaluationInstructions: String(body.evaluationInstructions || ''),
    maxMarks: Math.max(0, Math.min(1000, Number(body.maxMarks) || 10)), evaluationPoints,
    active: true, displayOrder: Number(body.displayOrder) || 0, createdBy: req.user._id, version: 1
  });
  res.status(201).json(await question.populate('category', 'name'));
});
router.patch('/questions/:id', allow('admin'), async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const question = await InterviewQuestion.findById(req.params.id);
  if (!question) return res.sendStatus(404);
  const allowed = ['title', 'description', 'industry', 'degree', 'course', 'category', 'difficulty', 'questionType', 'options', 'expectedAnswer', 'evaluationInstructions', 'maxMarks', 'evaluationPoints', 'active', 'displayOrder'];
  let changed = false;
  for (const key of allowed) if (req.body[key] !== undefined) {
    if (key === 'category' && !idOk(req.body.category)) return res.status(400).json({ message: 'Invalid question category.' });
    question[key] = req.body[key]; changed = true;
  }
  if (changed) question.version += 1;
  await question.save();
  res.json(await question.populate('category', 'name'));
});

// Schedules are stored as UTC instants; timezone is retained for display and invite context.
router.get('/', async (req, res) => {
  const filter = await visibleInterviewFilter(req.user);
  if (!filter) return res.sendStatus(403);
  if (req.query.from || req.query.to) {
    filter.startAt = {};
    const from = req.query.from ? asDate(req.query.from) : null;
    const to = req.query.to ? asDate(req.query.to) : null;
    if ((req.query.from && !from) || (req.query.to && !to) || (from && to && to <= from)) return res.status(400).json({ message: 'Invalid calendar date range.' });
    if (from) filter.startAt.$gte = from;
    if (to) filter.startAt.$lt = to;
  }
  if (req.query.status) filter.status = req.query.status;
  const interviews = await populateInterview(Interview.find(filter)).sort({ startAt: 1 }).limit(500).lean();
  res.json(interviews.map(item => redactInterviewForRole(item, req.user)));
});

router.post('/', allow('admin', 'supervisor'), async (req, res) => {
  const { candidateId, interviewerId, startAt: startInput, endAt: endInput } = req.body;
  if (!idOk(candidateId) || !idOk(interviewerId)) return res.status(400).json({ message: 'Select a valid candidate and interviewer.' });
  const startAt = asDate(startInput), endAt = asDate(endInput);
  if (!startAt || !endAt || endAt <= startAt || startAt < new Date(Date.now() - 60 * 1000)) return res.status(400).json({ message: 'Choose a valid future date and end time after the start time.' });
  if (!await mentorCanManage(req.user, candidateId)) return res.sendStatus(403);
  const [candidate, interviewer] = await Promise.all([
    Intern.findById(candidateId).populate('user', 'name email'),
    User.findOne({ _id: interviewerId, role: 'interviewer', active: true })
  ]);
  if (!candidate) return res.status(404).json({ message: 'Candidate not found.' });
  if (!interviewer) return res.status(400).json({ message: 'Choose an active interviewer account.' });
  if (!validateUrl(req.body.meetingLink)) return res.status(400).json({ message: 'Meeting link must be a valid HTTP or HTTPS URL.' });
  if (!validTimezone(req.body.timezone || 'Asia/Kolkata')) return res.status(400).json({ message: 'Choose a valid IANA timezone.' });
  const conflicts = await hasConflict({ interviewerId, candidateId, startAt, endAt });
  if (conflicts.interviewerConflict) return res.status(409).json({ message: 'The interviewer already has an interview during this time.' });
  if (conflicts.candidateConflict) return res.status(409).json({ message: 'The candidate already has an interview during this time.' });

  const questionIds = Array.isArray(req.body.questionIds) ? req.body.questionIds.filter(idOk) : [];
  const questions = questionIds.length ? await InterviewQuestion.find({ _id: { $in: questionIds }, active: true }).populate('category', 'name') : [];
  const snapshots = questions.map(q => ({ questionId: q._id, version: q.version, title: q.title, description: q.description, categoryName: q.category?.name || '', questionType: q.questionType, maxMarks: q.maxMarks, evaluationInstructions: q.evaluationInstructions, evaluationPoints: q.evaluationPoints.map(p => ({ label: p.label, description: p.description, maxMarks: p.maxMarks, weight: p.weight, required: p.required, ratingScale: p.ratingScale })) }));
  const booking = await withInterviewSchedulingLock(
    async session => {

      const conflicts = await hasConflict({
        interviewerId,
        candidateId,
        startAt,
        endAt,
        session
      });

      if (conflicts.interviewerConflict) {
        return {
          conflict: 'The interviewer already has an interview during this time.'
        };
      }

      if (conflicts.candidateConflict) {
        return {
          conflict: 'The candidate already has an interview during this time.'
        };
      }

      const [interview] = await Interview.create([{
        candidate: candidate._id,
        interviewer: interviewer._id,
        industry: String(
          req.body.industry ?? candidate.industry ?? ''
        ).slice(0, 120),
        degree: String(req.body.degree ?? '').slice(0, 120),
        course: String(
          req.body.course ?? candidate.course ?? ''
        ).slice(0, 120),
        startAt,
        endAt,
        timezone: String(
          req.body.timezone || 'Asia/Kolkata'
        ).slice(0, 100),
        mode: ['online', 'onsite', 'phone'].includes(req.body.mode)
          ? req.body.mode
          : 'online',
        meetingLink: String(req.body.meetingLink || '').slice(0, 1000),
        location: String(req.body.location || '').slice(0, 500),
        instructions: String(req.body.instructions || '').slice(0, 5000),
        internalNotes: String(req.body.internalNotes || '').slice(0, 5000),
        questions: snapshots,
        createdBy: req.user._id
      }], { session });

      return { interview };
    }
  );

  if (booking.conflict) {
    return res.status(409).json({
      message: booking.conflict
    });
  }

  const interview = booking.interview;

  await Promise.allSettled([
    notify(candidate.user?._id, 'Interview scheduled', `Your interview is scheduled for ${startAt.toLocaleString('en-IN', { timeZone: interview.timezone })}.`, req.user._id),
    notify(interviewer._id, 'New interview assigned', `${candidate.fullName} is assigned to you for an interview.`, req.user._id),
    audit(req.user._id, 'interview_scheduled', `${candidate.fullName}; ${interviewer.name}; ${startAt.toISOString()}`)
  ]);
  const scheduleText = `Candidate: ${candidate.fullName}\nInterviewer: ${interviewer.name}\nDate and time: ${startAt.toLocaleString('en-IN', { timeZone: interview.timezone })}\nMode: ${interview.mode}\nMeeting link: ${interview.meetingLink || 'Not provided'}\nInstructions: ${interview.instructions || 'Please sign in to the Saandrone portal for details.'}`;
  await Promise.all([safeEmail(candidate.email, 'Your Saandrone interview has been scheduled', scheduleText), safeEmail(interviewer.email, 'New Saandrone interview assignment', scheduleText)]);
  res.status(201).json(redactInterviewForRole(await populateInterview(Interview.findById(interview._id)), req.user));
});
// Get interview availability

router.get('/availability',
  allow('intern', 'interviewer'),
  async (req, res, next) => {
    try {
      const slots = await InterviewAvailability.find({
        user: req.user._id,
        start: { $gte: new Date() }
      }).sort({ start: 1 }).lean();

      res.json(slots);

    } catch (error) {
      next(error);
    }
  }
);
// Submit availability and automatically schedule an interview

router.post('/availability',
  allow('intern', 'interviewer'),
  async (req, res, next) => {
    try {

      // Validate the selected time slot
      if (typeof req.body.startAt !== 'string') {
        return res.status(400).json({
          message: 'Please select a valid time slot.'
        });
      }

      const start = new Date(req.body.startAt);

      if (
        !Number.isFinite(start.getTime()) ||
        start <= new Date() ||
        start.getTime() % SLOT_DURATION !== 0 ||
        start.getTime() > Date.now() + 90 * DAY
      ) {
        return res.status(400).json({
          message: 'Select a valid future 30-minute slot within 90 days.'
        });
      }

      const end = new Date(
        start.getTime() + SLOT_DURATION
      );

      // Identify whether the user is a student or HR
      const kind = req.user.role === 'intern'
        ? 'student'
        : 'host';

      if (
        kind === 'student' &&
        !await Intern.exists({ user: req.user._id })
      ) {
        return res.status(404).json({
          message: 'Student profile not found.'
        });
      }

      await InterviewAvailability.init();

      const filter = {
        user: req.user._id,
        start
      };

      // Save the availability in MongoDB
      try {
        await InterviewAvailability.updateOne(
          filter,
          {
            $setOnInsert: {
              user: req.user._id,
              kind,
              start,
              end,
              status: 'open'
            }
          },
          { upsert: true }
        );
      } catch (error) {
        if (error.code !== 11000) throw error;
      }

      // Trigger automatic scheduling
      let matched;

      try {
        matched = await matchInterviewSlot(
          start,
          req.user._id
        );
      } catch (error) {
        console.error('Automatic scheduling failed:', error);

        return res.status(503).json({
          message: 'Availability saved. Please retry matching.'
        });
      }

      // Send confirmation notifications
      if (matched) {

        const {
          interview,
          candidate,
          interviewer
        } = matched;

        const interviewTime =
          interview.startAt.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata'
          });

        await Promise.allSettled([

          notify(
            candidate.user,
            'Interview confirmed',
            `Your interview with ${interviewer.name} is scheduled for ${interviewTime}.`,
            req.user._id
          ),

          notify(
            interviewer._id,
            'Interview assigned',
            `Your interview with ${candidate.fullName} is scheduled for ${interviewTime}.`,
            req.user._id
          ),

          audit(
            req.user._id,
            'interview_auto_scheduled',
            String(interview._id)
          )

        ]);
      }

      const slot = await InterviewAvailability
        .findOne(filter)
        .lean();

      return res.status(200).json({
        slot,
        message: slot?.status === 'matched'
          ? 'Interview automatically confirmed.'
          : 'Availability saved. Waiting for a matching participant.'
      });

    } catch (error) {
      next(error);
    }
  }
);
// Withdraw an unmatched time slot

router.delete('/availability/:id',
  allow('intern', 'interviewer'),
  async (req, res, next) => {
    try {

      if (!idOk(req.params.id)) {
        return res.sendStatus(400);
      }

      const slot =
        await InterviewAvailability.findOneAndDelete({
          _id: req.params.id,
          user: req.user._id,
          status: 'open'
        });

      if (!slot) {
        return res.status(409).json({
          message: 'Only your own unmatched slots can be withdrawn.'
        });
      }

      res.json({
        message: 'Availability removed successfully.'
      });

    } catch (error) {
      next(error);
    }
  }
);

router.get('/:id', async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const filter = await visibleInterviewFilter(req.user);
  if (!filter) return res.sendStatus(403);
  const interview = await populateInterview(Interview.findOne({ _id: req.params.id, ...filter }));
  if (!interview) return res.sendStatus(404);
  res.json(redactInterviewForRole(interview, req.user));
});
router.patch('/:id', allow('admin', 'supervisor'), async (req, res) => {
  if (!idOk(req.params.id)) {
    return res.sendStatus(404);
  }

  const updated = await withInterviewSchedulingLock(
    async session => {

      const interview = await Interview
        .findById(req.params.id)
        .populate('candidate')
        .session(session);

      if (!interview || !interview.candidate) {
        return { error: 404 };
      }

      if (!await mentorCanManage(req.user, interview.candidate._id)) {
        return { error: 403 };
      }

      const nextStart = req.body.startAt !== undefined
        ? asDate(req.body.startAt)
        : interview.startAt;

      const nextEnd = req.body.endAt !== undefined
        ? asDate(req.body.endAt)
        : interview.endAt;

      if (
        !nextStart ||
        !nextEnd ||
        nextEnd <= nextStart ||
        nextStart < new Date(Date.now() - 60000)
      ) {
        return {
          error: 400,
          message: 'The interview date/time range is invalid or in the past.'
        };
      }

      const nextInterviewerId =
        req.body.interviewerId || interview.interviewer;

      if (!idOk(nextInterviewerId)) {
        return {
          error: 400,
          message: 'Invalid interviewer.'
        };
      }

      const interviewer = await User.findOne({
        _id: nextInterviewerId,
        role: 'interviewer',
        active: true
      }).session(session);

      if (!interviewer) {
        return {
          error: 400,
          message: 'Choose an active interviewer account.'
        };
      }

      const changedTime =
        nextStart.getTime() !== interview.startAt.getTime() ||
        nextEnd.getTime() !== interview.endAt.getTime() ||
        String(nextInterviewerId) !== String(interview.interviewer);

      if (changedTime) {

        const conflicts = await hasConflict({
          interviewerId: nextInterviewerId,
          candidateId: interview.candidate._id,
          startAt: nextStart,
          endAt: nextEnd,
          excludeId: interview._id,
          session
        });

        if (conflicts.interviewerConflict) {
          return {
            error: 409,
            message: 'The interviewer already has an interview during this time.'
          };
        }

        if (conflicts.candidateConflict) {
          return {
            error: 409,
            message: 'The candidate already has an interview during this time.'
          };
        }

        interview.rescheduleHistory.push({
          startAt: interview.startAt,
          endAt: interview.endAt,
          changedBy: req.user._id,
          reason: String(req.body.reason || '').slice(0, 1000)
        });

        interview.status = 'rescheduled';
      }

      interview.startAt = nextStart;
      interview.endAt = nextEnd;
      interview.interviewer = nextInterviewerId;
      interview.updatedBy = req.user._id;

      for (const key of [
        'timezone',
        'mode',
        'meetingLink',
        'location',
        'instructions',
        'internalNotes',
        'industry',
        'degree',
        'course'
      ]) {
        if (req.body[key] !== undefined) {
          interview[key] = String(req.body[key]).slice(
            0,
            key === 'instructions' || key === 'internalNotes'
              ? 5000
              : 1000
          );
        }
      }

      if (!validateUrl(interview.meetingLink)) {
        return {
          error: 400,
          message: 'Meeting link must be a valid HTTP or HTTPS URL.'
        };
      }

      if (!validTimezone(interview.timezone)) {
        return {
          error: 400,
          message: 'Choose a valid IANA timezone.'
        };
      }

      await interview.save({ session });

      return {
        interview,
        interviewer,
        nextStart
      };
    }
  );

  if (updated.error) {
    if (!updated.message) {
      return res.sendStatus(updated.error);
    }

    return res.status(updated.error).json({
      message: updated.message
    });
  }

  const { interview, interviewer, nextStart } = updated;

  const candidateUser = await User.findById(interview.candidate.user);
  await Promise.allSettled([
    notify(candidateUser?._id, 'Interview updated', `Your interview details have changed. New time: ${nextStart.toLocaleString('en-IN', { timeZone: interview.timezone })}.`, req.user._id),
    notify(interviewer._id, 'Interview assignment updated', `The interview with ${interview.candidate.fullName} has been updated.`, req.user._id),
    audit(req.user._id, 'interview_updated', `${interview._id}`)
  ]);
  const text = `Your interview details have been updated.\nDate and time: ${nextStart.toLocaleString('en-IN', { timeZone: interview.timezone })}\nMeeting link: ${interview.meetingLink || 'Not provided'}`;
  await Promise.all([safeEmail(interview.candidate.email, 'Saandrone interview updated', text), safeEmail(interviewer.email, 'Saandrone interview assignment updated', text)]);
  res.json(redactInterviewForRole(await populateInterview(Interview.findById(interview._id)), req.user));
});
router.patch('/:id/status', async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);

  const allowedStatuses = req.user.role === 'interviewer' ? ['confirmed', 'in_progress', 'absent'] : ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'absent'];
  if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ message: 'This role cannot set the requested interview status.' });
  const updated = await withInterviewSchedulingLock(
    async session => {

      const interview = await Interview
        .findById(req.params.id)
        .populate('candidate')
        .session(session);

      if (!interview || !interview.candidate) {
        return { error: 404 };
      }

      const mayUpdate =
        req.user.role === 'admin' ||
        (
          req.user.role === 'interviewer' &&
          String(interview.interviewer) === String(req.user._id)
        );

      if (!mayUpdate) {
        return { error: 403 };
      }

      if (
        interview.status === 'cancelled' &&
        req.body.status !== 'cancelled'
      ) {
        const conflicts = await hasConflict({
          interviewerId: interview.interviewer,
          candidateId: interview.candidate._id,
          startAt: interview.startAt,
          endAt: interview.endAt,
          excludeId: interview._id,
          session
        });

        if (
          conflicts.interviewerConflict ||
          conflicts.candidateConflict
        ) {
          return { error: 409 };
        }
      }

      interview.status = req.body.status;
      interview.updatedBy = req.user._id;

      await interview.save({ session });

      return { interview };
    }
  );

  if (updated.error === 409) {
    return res.status(409).json({
      message: 'The interview time slot is already booked.'
    });
  }

  if (updated.error) {
    return res.sendStatus(updated.error);
  }

  const interview = updated.interview;
  const [candidateUser, interviewer] = await Promise.all([
    User.findById(interview.candidate.user),
    User.findById(interview.interviewer)
  ]);
  const statusText = req.body.status.replace('_', ' ');
  await Promise.allSettled([notify(candidateUser?._id, 'Interview status updated', `Your interview status is now ${statusText}.`, req.user._id)]);
  if (req.body.status === 'cancelled') {
    const text = `The interview scheduled for ${interview.startAt.toLocaleString('en-IN', { timeZone: interview.timezone })} has been cancelled. Sign in to the Saandrone portal for the latest details.`;
    await Promise.all([safeEmail(interview.candidate.email, 'Saandrone interview cancelled', text), safeEmail(interviewer?.email, 'Saandrone interview cancelled', text)]);
  }
  await Promise.allSettled([audit(req.user._id, 'interview_status_changed', `${interview._id}: ${req.body.status}`)]);
  res.json(redactInterviewForRole(await populateInterview(Interview.findById(interview._id)), req.user));
});
router.put('/:id/assessment', async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const interview = await Interview.findById(req.params.id);
  if (!interview) return res.sendStatus(404);
  const mayAssess = req.user.role === 'admin' || (req.user.role === 'interviewer' && String(interview.interviewer) === String(req.user._id));
  if (!mayAssess) return res.sendStatus(403);
  if (interview.assessment?.submittedAt && req.user.role !== 'admin') return res.status(409).json({ message: 'This assessment has already been submitted.' });
  const body = req.body || {};
  const numericFields = ['communication', 'technical', 'industryKnowledge', 'problemSolving', 'professionalBehaviour', 'overallPerformance'];
  for (const key of numericFields) {
    if (body[key] !== undefined && (!Number.isFinite(Number(body[key])) || Number(body[key]) < 0 || Number(body[key]) > 5)) return res.status(400).json({ message: `${key} must be between 0 and 5.` });
  }
  if (Array.isArray(body.responses) && body.responses.length > 100) return res.status(400).json({ message: 'Too many question responses.' });
  const responses = [];
  for (const submitted of (Array.isArray(body.responses) ? body.responses : [])) {
    const snapshot = interview.questions.find(question => String(question.questionId) === String(submitted.questionId));
    if (!snapshot) return res.status(400).json({ message: 'An assessment response does not match this interview question set.' });
    const maxMarks = Math.max(0, Number(snapshot.maxMarks) || 0);
    const score = Number(submitted.score) || 0;
    if (score < 0 || score > maxMarks) return res.status(400).json({ message: `Question score must be between 0 and ${maxMarks}.` });
    const pointScores = [];
    for (const point of (snapshot.evaluationPoints || [])) {
      const supplied = (Array.isArray(submitted.pointScores) ? submitted.pointScores : []).find(item => item.label === point.label) || {};
      const pointMax = Math.max(0, Number(point.maxMarks) || 0);
      const pointScore = Number(supplied.score) || 0;
      if (pointScore < 0 || pointScore > pointMax) return res.status(400).json({ message: `Evaluation point score for ${point.label} must be between 0 and ${pointMax}.` });
      pointScores.push({ label: point.label, score: pointScore, maxMarks: pointMax, rating: String(supplied.rating || '').slice(0, 40), comment: String(supplied.comment || '').slice(0, 1000) });
    }
    responses.push({ questionId: String(snapshot.questionId), questionTitle: snapshot.title, covered: Boolean(submitted.covered), score, maxMarks, observations: String(submitted.observations || '').slice(0, 3000), pointScores });
  }
  const totalScore = responses.reduce((sum, item) => sum + item.score, 0);
  const maximumScore = responses.reduce((sum, item) => sum + item.maxMarks, 0);
  const recommendationValues = ['highly_recommended', 'recommended', 'recommended_with_training', 'needs_improvement', 'not_recommended'];
  const recommendation = recommendationValues.includes(body.recommendation) ? body.recommendation : '';
  interview.assessment = {
    responses, ...Object.fromEntries(numericFields.map(key => [key, body[key] === undefined ? undefined : Number(body[key])])),
    strengths: String(body.strengths || '').slice(0, 3000), improvementAreas: String(body.improvementAreas || '').slice(0, 3000), comments: String(body.comments || '').slice(0, 5000), recommendation, totalScore, maximumScore,
    submittedAt: body.submit === true ? new Date() : null,
    submittedBy: body.submit === true ? req.user._id : null
  };
  if (body.submit === true) interview.status = 'completed';
  interview.updatedBy = req.user._id;
  await interview.save();
  const candidate = await Intern.findById(interview.candidate).select('user fullName');
  await Promise.allSettled([
    notify(candidate?.user, body.submit ? 'Interview assessment submitted' : 'Interview assessment saved', body.submit ? 'Your interview assessment has been submitted.' : 'Your interviewer saved assessment progress.', req.user._id),
    audit(req.user._id, body.submit ? 'interview_assessment_submitted' : 'interview_assessment_saved', String(interview._id))
  ]);
  res.json({ message: body.submit ? 'Assessment submitted.' : 'Assessment saved.', assessment: interview.assessment, status: interview.status });
});

export default router;
