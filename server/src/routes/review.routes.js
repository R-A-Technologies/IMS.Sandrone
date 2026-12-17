import { Router } from 'express';
import Review from '../models/Review.js';
import Intern from '../models/Intern.js';
import { protect, allow } from '../middleware/auth.js';
const router = Router(); router.use(protect);
router.get('/', async (req, res) => {
  if (!['admin', 'supervisor', 'intern'].includes(req.user.role)) return res.sendStatus(403);
  const filter = {};
  if (req.user.role === 'intern') { const own = await Intern.findOne({user:req.user._id}); if(!own)return res.json([]); filter.intern=own._id; }
  else if(req.user.role==='supervisor'){const ids=await Intern.find({supervisor:req.user._id}).distinct('_id');filter.intern={$in:ids};}
  else if(req.user.role==='admin'&&req.query.internId)filter.intern=req.query.internId;
  else if(req.user.role==='company')return res.sendStatus(403);
  res.json(await Review.find(filter).populate('reviewer', 'name').sort({ createdAt: -1 }));
});
router.post('/', allow('admin','supervisor'), async (req, res) => {
  const intern = await Intern.findById(req.body.internId);
  if (!intern) return res.sendStatus(404);
  if (req.user.role === 'supervisor' && String(intern.supervisor) !== String(req.user._id)) return res.sendStatus(403);
  const review = await Review.create({ ...req.body, reviewer: req.user._id, status: 'submitted' });
  res.status(201).json(review);
});
router.patch('/:id/approve', allow('admin'), async (req,res)=>{const review=await Review.findByIdAndUpdate(req.params.id,{status:'approved'},{new:true});if(!review)return res.sendStatus(404);res.json(review);});
export default router;
