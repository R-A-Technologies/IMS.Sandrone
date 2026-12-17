import { Router } from 'express';
import Comment from '../models/Comment.js';
import Intern from '../models/Intern.js';
import { protect, allow } from '../middleware/auth.js';
const router = Router(); router.use(protect, allow('admin', 'supervisor', 'intern'));
router.get('/', async (req, res) => {
  if (req.user.role === 'company') return res.sendStatus(403);
  const intern = await Intern.findById(req.query.internId);
  if (!intern) return res.sendStatus(404);
  if (req.user.role === 'intern' && String(intern.user) !== String(req.user._id)) return res.sendStatus(403);
  if (req.user.role === 'supervisor' && String(intern.supervisor) !== String(req.user._id)) return res.sendStatus(403);
  const filter = { intern: intern._id };
  if (req.user.role === 'intern') filter.visibility = 'shared';
  res.json(await Comment.find(filter).populate('author', 'name role').sort({ createdAt: 1 }));
});
router.post('/', async (req, res) => {
  if (req.user.role === 'company') return res.sendStatus(403);
  const { internId, body, visibility = 'shared' } = req.body;
  const intern = await Intern.findById(internId);
  if (!intern || !body?.trim()) return res.status(400).json({ message: 'Intern and comment are required' });
  const owns = String(intern.user) === String(req.user._id);
  const assigned = String(intern.supervisor) === String(req.user._id);
  if (req.user.role === 'intern' && !owns) return res.sendStatus(403);
  if (req.user.role === 'supervisor' && !assigned) return res.sendStatus(403);
  const comment = await Comment.create({ intern: internId, author: req.user._id, body, visibility: req.user.role === 'admin' ? visibility : 'shared' });
  res.status(201).json(await comment.populate('author', 'name role'));
});
export default router;
