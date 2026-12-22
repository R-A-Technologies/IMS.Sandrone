import { Router } from 'express';
import Institution from '../models/institution.js';
import { protect, allow } from '../middleware/auth.js';

const router = Router();

const AICTEInstitutionsUrl =
  'https://all-india-institutions-data.vercel.app/api/institutions/states/tamil-nadu';
const institutionCacheMs = 60 * 60 * 1000;
let aicteInstitutionCache = null;

async function getAicteInstitutionNames() {
  if (aicteInstitutionCache && aicteInstitutionCache.expiresAt > Date.now()) {
    return aicteInstitutionCache.names;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(AICTEInstitutionsUrl, {
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`AICTE institution API returned ${response.status}.`);
    }

    const payload = await response.json();
    if (!Array.isArray(payload.data)) {
      throw new Error('AICTE institution API returned an invalid response.');
    }

    const names = [...new Set(
      payload.data
        .map(institution => institution.institute_name)
        .filter(name => typeof name === 'string')
        .map(name => name.trim().replace(/\s+/g, ' '))
        .filter(Boolean)
    )];

    aicteInstitutionCache = {
      names,
      expiresAt: Date.now() + institutionCacheMs
    };

    return names;
  } finally {
    clearTimeout(timeout);
  }
}

router.get('/', async (_req, res) => {
  try {
    const [aicteNames, listedInstitutions] = await Promise.all([
      getAicteInstitutionNames(),
      Institution.find({ status: 'listed' }).select('name').lean()
    ]);

    const institutionsByName = new Map(
      aicteNames.map(name => [name.toLocaleLowerCase('en'), { name }])
    );

    for (const institution of listedInstitutions) {
      institutionsByName.set(
        institution.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en'),
        institution
      );
    }

    const collator = new Intl.Collator('en', {
      sensitivity: 'base',
      numeric: true
    });
    const institutions = [...institutionsByName.values()]
      .sort((a, b) => collator.compare(a.name, b.name));

    res.json(institutions);
  } catch (error) {
    console.error('Unable to load Tamil Nadu institution directory:', error);
    res.status(502).json({
      message: 'Unable to load the Tamil Nadu institution list. Please try again later.'
    });
  }
});

router.get('/admin', protect, allow('admin'), async (_req, res) => {
  const institutions = await Institution.find().lean();
  const collator = new Intl.Collator('en', {
    sensitivity: 'base',
    numeric: true
  });
  institutions.sort((a, b) => collator.compare(a.name, b.name));

  res.json(institutions);
});

router.post('/', protect, allow('admin'), async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (!name || name.length > 200) {
    return res.status(400).json({
      message: 'Institution name is required and must be 200 characters or fewer.'
    });
  }

  try {
    const institution = await Institution.create({
      name,
      normalizedName: name.toLowerCase(),
      status: 'listed'
    });

    res.status(201).json(institution);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This institution is already in the directory.'
      });
    }

    throw error;
  }
});

router.patch('/:id', protect, allow('admin'), async (req, res) => {
  const { status } = req.body;

  if (!['listed', 'unlisted'].includes(status)) {
    return res.status(400).json({ message: 'Status must be listed or unlisted.' });
  }

  const institution = await Institution.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );

  if (!institution) return res.sendStatus(404);

  res.json(institution);
});

export default router;