
import express from 'express';

import {
  getLetterSettings,
  updateLetterSettings,
  getInternsForLetters,
  issueLetter,
  getMyLetter
} from '../controllers/letterController.js';

// Replace this import with your existing authentication middleware.
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Logged-in intern
router.get('/me', protect, getMyLetter);

// Admin settings
router.get('/settings', protect, adminOnly, getLetterSettings);
router.put('/settings', protect, adminOnly, updateLetterSettings);

// Admin letter issuance
router.get('/interns', protect, adminOnly, getInternsForLetters);
router.post('/', protect, adminOnly, issueLetter);

export default router;
