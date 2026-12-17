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

const router = Router();

router.post('/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 12, message: 'Too many registration attempts from this network. Try again later.' }), async (req, res) => {
  const { name, email, password, phone, college, department, course, industry, skills, applicationNote } = req.body;
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, email and password (8+ characters) are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'intern' });
  const applicationCode = `SAI-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const intern = await Intern.create({ user: user._id, applicationCode, fullName: name, email, phone, college, department, course, industry, skills: skills || [], applicationNote });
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
