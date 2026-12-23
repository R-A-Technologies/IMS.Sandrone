import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Intern from '../models/Intern.js';
import PublicProfile from '../models/publicProfile.js';
import crypto from 'node:crypto';
import { protect } from '../middleware/auth.js';
import { signToken } from '../utils/token.js';
import generatePublicShortId from '../utils/generatePublicShortId.js';
import { rateLimit } from '../middleware/rateLimit.js';
import Institution from '../models/institution.js';
import { Notification } from '../models/Platform.js';

const router = Router();

async function registerInstitutionRequest(name) {
  if (!name) return;

  const normalizedName = name.toLowerCase();
  if (await Institution.exists({ normalizedName })) return;

  try {
    await Institution.create({
      name,
      normalizedName,
      status: 'pending'
    });
  } catch (error) {
    if (error.code === 11000) return;
    throw error;
  }

  const admins = await User.find({ role: 'admin', active: true }).select('_id').lean();
  if (!admins.length) return;

  try {
    await Notification.insertMany(admins.map(admin => ({
      recipient: admin._id,
      type: 'system',
      title: 'Institution needs review',
      message: `${name} was entered during intern registration. Review it in the institution directory.`,
      expiresAt: new Date(Date.now() + 7 * 86400000)
    })));
  } catch (error) {
    console.error('Unable to notify administrators about an institution request:', error);
  }
}

router.post('/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 12, message: 'Too many registration attempts from this network. Try again later.' }), async (req, res) => {
  const { name, email, password, phone, college, department, course, industry, skills, applicationNote } = req.body;
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, email and password (8+ characters) are required' });
  const collegeName = typeof college === 'string' ? college.trim() : '';
  if (collegeName.length > 200) return res.status(400).json({ message: 'Institution name must be 200 characters or fewer.' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  await registerInstitutionRequest(collegeName);
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'intern' });
  const applicationCode = `SAI-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const intern = await Intern.create({ user: user._id, applicationCode, fullName: name, email, phone, college: collegeName, department, course, industry, skills: skills || [], applicationNote });
  await PublicProfile.create({ user: user._id, shortId:  generatePublicShortId()});
  res.status(201).json({ token: signToken(user._id), user: { id: user._id, name, email, role: user.role }, intern });
});
router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many sign-in attempts. Try again in a few minutes.' }), async (req, res) => {
  const user = await User.findOne({ email: req.body.email?.toLowerCase() }).select('+password');
  if (!user || !user.active || !await bcrypt.compare(req.body.password || '', user.password)) return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});
router.get('/me', protect, async (req, res) => res.json({ user: req.user }));
export default router;
