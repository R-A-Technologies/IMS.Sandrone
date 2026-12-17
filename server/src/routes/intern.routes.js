import { Router } from 'express';
import Intern from '../models/Intern.js';
import PublicProfile from '../models/publicProfile.js';
import { ActivityLog } from '../models/Platform.js';
import { protect, allow } from '../middleware/auth.js';
const router = Router();
router.use(protect);
router.get('/', async (req, res) => {
  if (!['admin', 'supervisor', 'intern'].includes(req.user.role)) return res.sendStatus(403);
  if (req.user.role === 'company') return res.status(403).json({ message: 'Companies can only view interns assigned by the administrator.' });
  const query = {};
  if (req.user.role === 'intern') query.user = req.user._id;
  if (req.user.role === 'supervisor') query.supervisor = req.user._id;
  if (req.query.status) query.status = req.query.status;
  if (req.query.q) query.$or = [{ fullName: new RegExp(req.query.q, 'i') }, { email: new RegExp(req.query.q, 'i') }, { college: new RegExp(req.query.q, 'i') }];
  const interns = await Intern.find(query).populate('user', 'name email').populate('supervisor', 'name email').sort({ createdAt: -1 }).lean();
  const ids=interns.map(i=>i.user?._id).filter(Boolean); const profiles=await PublicProfile.find({user:{$in:ids}}).select('user publicId visibility').lean(); const byUser=new Map(profiles.map(p=>[String(p.user),p]));
  res.json(interns.map(i=>({...i,publicProfile:byUser.get(String(i.user?._id))||null})));
});
router.get('/:id', async (req, res) => {
  if (!['admin', 'supervisor', 'intern'].includes(req.user.role)) return res.sendStatus(403);
  const intern = await Intern.findById(req.params.id).populate('user', 'name email').populate('supervisor', 'name email');
  if (!intern) return res.status(404).json({ message: 'Intern not found' });
  if (req.user.role === 'intern' && String(intern.user._id) !== String(req.user._id)) return res.sendStatus(403);
  if (req.user.role === 'supervisor' && String(intern.supervisor?._id) !== String(req.user._id)) return res.sendStatus(403);
  if (req.user.role === 'company') return res.sendStatus(403);
  res.json(intern);
});
router.patch('/:id', async (req, res) => {
  if (!['admin', 'intern'].includes(req.user.role)) return res.sendStatus(403);
  if (req.user.role === 'company' || req.user.role === 'supervisor') return res.sendStatus(403);
  const intern = await Intern.findById(req.params.id);
  if (!intern) return res.sendStatus(404);
  if (req.user.role === 'intern' && String(intern.user) !== String(req.user._id)) return res.sendStatus(403);
  const allowed = req.user.role === 'intern'
    ? ['phone','college','department','course','skills','portfolio','resumeUrl','applicationNote']
    : ['phone','college','department','course','skills','portfolio','resumeUrl','startDate','endDate','supervisor','adminNote'];
  allowed.forEach(key => { if (req.body[key] !== undefined) intern[key] = req.body[key]; });
  await intern.save(); res.json(intern);
});
router.patch('/:id/status', allow('admin'), async (req, res) => {
  const { status, adminNote, supervisor } = req.body;
  if (!['pending','approved','rejected','active','completed'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  const intern = await Intern.findByIdAndUpdate(req.params.id, { status, ...(adminNote !== undefined && { adminNote }), ...(supervisor && { supervisor }) }, { new: true }).populate('supervisor', 'name');
  if (!intern) return res.sendStatus(404);
  await ActivityLog.create({actor:req.user._id,intern:intern._id,action:'application_status_changed',detail:status}).catch(()=>{});
  res.json(intern);
});
export default router;
