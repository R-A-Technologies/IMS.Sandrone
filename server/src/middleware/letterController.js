
import Letter from '../models/Letter.js';
import LetterSettings from '../models/LetterSettings.js';
import Intern from '../models/Intern.js';

const getUserId = (req) =>
  req.user?._id || req.user?.id || req.user?.userId;

const getSettings = async () => {
  let settings = await LetterSettings.findOne({ key: 'global' });

  if (!settings) {
    settings = await LetterSettings.create({ key: 'global' });
  }

  return settings;
};

export const getLetterSettings = async (req, res) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateLetterSettings = async (req, res) => {
  try {
    const settings = await getSettings();

    const allowedFields = [
      'organizationName',
      'signatoryName',
      'designation',
      'tagline',
      'address',
      'logoUrl',
      'signatureUrl',
      'letterTitle',
      'subject',
      'referencePrefix',
      'bodyTemplate'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    });

    await settings.save();

    res.json({
      message: 'Letter settings saved successfully',
      settings
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInternsForLetters = async (req, res) => {
  try {
    const interns = await Intern.find()
      .select('fullName name email phone college course department status registerNumber')
      .sort({ createdAt: -1 });

    res.json(interns);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const replaceTemplate = (template, values) => {
  return template.replace(
    /{{\s*([a-zA-Z0-9_]+)\s*}}/g,
    (match, key) => values[key] ?? ''
  );
};

export const issueLetter = async (req, res) => {
  try {
    const { internId } = req.body;

    if (!internId) {
      return res.status(400).json({
        message: 'Intern selection is required'
      });
    }

    const intern = await Intern.findById(internId);

    if (!intern) {
      return res.status(404).json({
        message: 'Intern not found'
      });
    }

    if (!['approved', 'active'].includes(intern.status)) {
      return res.status(400).json({
        message: 'Only approved or active interns can receive approval letters'
      });
    }

    const settings = await getSettings();

    let letter = await Letter.findOne({ intern: intern._id });

    const issueDate = new Date();
    let letterNo = letter?.letterNo;

    if (!letterNo) {
      const count = await Letter.countDocuments();
      const serial = String(count + 1).padStart(5, '0');
      letterNo = `${settings.referencePrefix}-${issueDate.getFullYear()}-${serial}`;
    }

    const fullName = intern.fullName || intern.name || '';
    const registerNumber = intern.registerNumber || '';
    const qualification = intern.course || '';
    const college = intern.college || '';

    const values = {
      organizationName: settings.organizationName,
      internName: fullName,
      registerNumber,
      qualification,
      college
    };

    const body = replaceTemplate(settings.bodyTemplate, values);

    const branding = {
      organizationName: settings.organizationName,
      signatoryName: settings.signatoryName,
      designation: settings.designation,
      tagline: settings.tagline,
      address: settings.address,
      logoUrl: settings.logoUrl,
      signatureUrl: settings.signatureUrl
    };

    const internSnapshot = {
      fullName,
      registerNumber,
      qualification,
      college
    };

    const data = {
      letterNo,
      title: settings.letterTitle,
      subject: settings.subject,
      body,
      issuedBy: getUserId(req),
      issuedAt: issueDate,
      branding,
      internSnapshot
    };

    if (letter) {
      Object.assign(letter, data);
    } else {
      letter = new Letter({
        intern: intern._id,
        ...data
      });
    }

    await letter.save();

    res.json({
      message: 'Approval letter issued successfully',
      letter
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyLetter = async (req, res) => {
  try {
    const userId = getUserId(req);

    // IMPORTANT:
    // This assumes Intern.user references the authenticated User.
    const intern = await Intern.findOne({ user: userId });

    if (!intern) {
      return res.status(404).json({
        message: 'Your intern profile was not found'
      });
    }

    const letter = await Letter.findOne({
      intern: intern._id
    }).populate('issuedBy', 'name');

    if (!letter) {
      return res.status(404).json({
        message: 'Your approval letter has not been issued yet'
      });
    }

    res.json(letter);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
