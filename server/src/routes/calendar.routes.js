import { Router } from 'express';
import mongoose from 'mongoose';
import CalendarEvent from '../models/CalendarEvent.js';
import { Interview } from '../models/Interview.js';
import { protect, allow } from '../middleware/auth.js';
import Intern from '../models/Intern.js';
import { Notification, ActivityLog } from '../models/Platform.js';

const router = Router();
router.use(protect);
const idOk = value => mongoose.isValidObjectId(value);
const toDate = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d; };
const isMentor = user => user.role === 'supervisor';

async function eventFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'interviewer') return { $or: [{ assignedUsers: user._id }, { createdBy: user._id }, { visibility: 'workspace' }] };
  if (user.role === 'intern') {
    const intern = await Intern.findOne({ user: user._id }).select('_id');
    return { $or: [{ assignedUsers: user._id }, { assignedInterns: intern?._id || null }, { visibility: 'workspace' }] };
  }
  if (isMentor(user)) {
    const ids = await Intern.find({ supervisor: user._id }).distinct('_id');
    return { $or: [{ createdBy: user._id }, { assignedUsers: user._id }, { assignedInterns: { $in: ids } }, { visibility: 'workspace' }] };
  }
  return null;
}
async function notifyMany(ids, title, message, sender) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (unique.length) await Notification.insertMany(unique.map(recipient => ({ recipient, sender, type: 'system', title, message, expiresAt: new Date(Date.now() + 7 * 86400000) })), { ordered: false });
}

router.get('/', async (req, res) => {
  if (req.user.role === 'company') return res.sendStatus(403);
  const from = req.query.from ? toDate(req.query.from) : null;
  const to = req.query.to ? toDate(req.query.to) : null;
  if ((req.query.from && !from) || (req.query.to && !to) || (from && to && to <= from)) return res.status(400).json({ message: 'Invalid calendar date range.' });
  const dateFilter = {};
  if (from || to) dateFilter.startAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lt: to } : {}) };
  const filter = await eventFilter(req.user);
  if (!filter) return res.sendStatus(403);
  const [events, interviews] = await Promise.all([
    CalendarEvent.find({ ...filter, ...dateFilter }).populate('createdBy', 'name role').populate('assignedUsers', 'name role').sort({ startAt: 1 }).limit(500).lean(),
    (async () => {
      let interviewFilter = {};
      if (req.user.role === 'admin') interviewFilter = {};
      else if (req.user.role === 'interviewer') interviewFilter.interviewer = req.user._id;
      else if (req.user.role === 'intern') { const intern = await Intern.findOne({ user: req.user._id }).select('_id'); interviewFilter.candidate = intern?._id || null; }
      else if (isMentor(req.user)) interviewFilter.candidate = { $in: await Intern.find({ supervisor: req.user._id }).distinct('_id') };
      else return [];
      return Interview.find({ ...interviewFilter, ...dateFilter }).populate('candidate', 'fullName email industry course').populate('interviewer', 'name').sort({ startAt: 1 }).limit(500).lean();
    })()
  ]);
  if (req.user.role !== 'admin') {
    interviews.forEach(item => { delete item.internalNotes; if (req.user.role === 'intern') { delete item.assessment; delete item.questions; delete item.rescheduleHistory; } });
  }
  res.json({ events, interviews });
});

router.post('/events', allow('admin', 'supervisor'), async (req, res) => {
  const title = String(req.body.title || '').trim();
  const startAt = toDate(req.body.startAt), endAt = toDate(req.body.endAt);
  if (!title || !startAt || !endAt || endAt <= startAt) return res.status(400).json({ message: 'Title and a valid start/end time are required.' });
  try { new Intl.DateTimeFormat('en-US', { timeZone: req.body.timezone || 'Asia/Kolkata' }); } catch { return res.status(400).json({ message: 'Choose a valid IANA timezone.' }); }
  const assignedUsers = Array.isArray(req.body.assignedUsers) ? req.body.assignedUsers.filter(idOk) : [];
  const assignedInterns = Array.isArray(req.body.assignedInterns) ? req.body.assignedInterns.filter(idOk) : [];
  if (assignedInterns.length && await Intern.countDocuments({ _id: { $in: assignedInterns } }) !== new Set(assignedInterns.map(String)).size) return res.status(400).json({ message: 'One or more assigned interns do not exist.' });
  if (req.body.meetingLink) { try { const url = new URL(req.body.meetingLink); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); } catch { return res.status(400).json({ message: 'Meeting link must be a valid HTTP or HTTPS URL.' }); } }
  if (isMentor(req.user)) {
    if (req.body.visibility === 'workspace' && assignedInterns.length === 0) {
      const ownInterns = await Intern.find({ supervisor: req.user._id }).select('_id user').lean();
      for (const row of ownInterns) { assignedInterns.push(row._id); if (row.user) assignedUsers.push(row.user); }
    }
    const allowedInterns = await Intern.find({ _id: { $in: assignedInterns }, supervisor: req.user._id }).distinct('_id');
    if (allowedInterns.length !== assignedInterns.length) return res.status(403).json({ message: 'Mentors can only schedule events for their assigned interns.' });
    const allowedUsers = await Intern.find({ _id: { $in: allowedInterns } }).distinct('user');
    for (const userId of allowedUsers) assignedUsers.push(userId);
  }
  const uniqueUsers = [...new Set(assignedUsers.map(String))];
  if (uniqueUsers.length && await mongoose.model('User').countDocuments({ _id: { $in: uniqueUsers }, active: true }) !== uniqueUsers.length) return res.status(400).json({ message: 'One or more assigned users are invalid or inactive.' });
  const event = await CalendarEvent.create({
    title, description: String(req.body.description || '').slice(0, 5000), eventType: String(req.body.eventType || 'general').slice(0, 80), startAt, endAt,
    timezone: String(req.body.timezone || 'Asia/Kolkata').slice(0, 100), location: String(req.body.location || '').slice(0, 500), meetingLink: String(req.body.meetingLink || '').slice(0, 1000), instructions: String(req.body.instructions || '').slice(0, 5000),
    priority: ['low', 'normal', 'high'].includes(req.body.priority) ? req.body.priority : 'normal', visibility: req.body.visibility === 'workspace' && req.user.role === 'admin' ? 'workspace' : 'assigned', assignedUsers: uniqueUsers, assignedInterns, createdBy: req.user._id
  });
  await Promise.allSettled([notifyMany(uniqueUsers, 'New calendar event', `${title} has been scheduled.`, req.user._id), ActivityLog.create({ actor: req.user._id, action: 'calendar_event_created', detail: title })]);
  res.status(201).json(event);
});

router.patch('/events/:id', allow('admin', 'supervisor'), async (req, res) => {
  if (!idOk(req.params.id)) return res.sendStatus(404);
  const event = await CalendarEvent.findById(req.params.id);
  if (!event) return res.sendStatus(404);
  if (isMentor(req.user) && String(event.createdBy) !== String(req.user._id)) return res.sendStatus(403);
  for (const key of ['title', 'description', 'eventType', 'timezone', 'location', 'meetingLink', 'instructions']) if (req.body[key] !== undefined) event[key] = String(req.body[key]).slice(0, key === 'description' || key === 'instructions' ? 5000 : 1000);
  if (req.body.startAt !== undefined) { const d = toDate(req.body.startAt); if (!d) return res.status(400).json({ message: 'Invalid start date.' }); event.startAt = d; }
  if (req.body.endAt !== undefined) { const d = toDate(req.body.endAt); if (!d) return res.status(400).json({ message: 'Invalid end date.' }); event.endAt = d; }
  if (event.endAt <= event.startAt) return res.status(400).json({ message: 'End time must be after start time.' });
  if (event.meetingLink) { try { const url = new URL(event.meetingLink); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); } catch { return res.status(400).json({ message: 'Meeting link must be a valid HTTP or HTTPS URL.' }); } }
  if (req.body.status && ['scheduled', 'cancelled'].includes(req.body.status)) event.status = req.body.status;
  event.updatedBy = req.user._id;
  await event.save();
  await Promise.allSettled([notifyMany(event.assignedUsers, event.status === 'cancelled' ? 'Calendar event cancelled' : 'Calendar event updated', `${event.title} has been ${event.status === 'cancelled' ? 'cancelled' : 'updated'}.`, req.user._id)]);
  res.json(event);
});

export default router;
