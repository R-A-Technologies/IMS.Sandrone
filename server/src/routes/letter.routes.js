import { Router } from 'express';
import mongoose from 'mongoose';

import Letter from '../models/Letter.js';
import Intern from '../models/Intern.js';

import { protect, allow } from '../middleware/auth.js';

import {
  getLetterSettings,
  updateLetterSettings,
  getInternsForLetters,
  issueLetter,
  getMyLetter
} from '../middleware/letterController.js';

const router = Router();

router.use(protect);

// ========================================
// INTERN: GET OWN APPROVAL LETTER
// ========================================
router.get('/me', allow('intern'), getMyLetter);

// ========================================
// ADMIN: LETTER SETTINGS
// ========================================
router.get('/settings', allow('admin'), getLetterSettings);

router.put('/settings', allow('admin'), updateLetterSettings);

// ========================================
// ADMIN: INTERN LIST FOR LETTER ISSUANCE
// ========================================
router.get('/interns', allow('admin'), getInternsForLetters);

// ========================================
// ADMIN: ISSUE APPROVAL LETTER
// ========================================
router.post('/', allow('admin'), issueLetter);

// ========================================
// ADMIN: GET LETTER BY INTERN ID
// ========================================
router.get('/:internId', async (req, res, next) => {
  try {
    const { internId } = req.params;

    // Prevent invalid MongoDB ObjectId errors
    if (!mongoose.isValidObjectId(internId)) {
      return res.status(400).json({
        message: 'Invalid intern ID'
      });
    }

    const intern = await Intern.findById(internId);

    if (!intern) {
      return res.status(404).json({
        message: 'Intern not found'
      });
    }

    if (req.user.role === 'company') {
      return res.sendStatus(403);
    }

    if (
      req.user.role === 'intern' &&
      String(intern.user) !== String(req.user._id)
    ) {
      return res.sendStatus(403);
    }

    if (
      req.user.role === 'supervisor' &&
      String(intern.supervisor) !== String(req.user._id)
    ) {
      return res.sendStatus(403);
    }

    const letter = await Letter.findOne({
      intern: intern._id
    }).populate('issuedBy', 'name');

    return res.json(letter);

  } catch (error) {
    next(error);
  }
});

export default router;