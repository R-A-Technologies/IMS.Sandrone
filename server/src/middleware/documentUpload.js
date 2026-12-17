
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import Intern from '../models/Intern.js';

const uploadDirectory = path.resolve('private_uploads');

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png'
];

const storage = multer.diskStorage({
  destination: (req, _file, callback) => {
    Intern.findOne({ user: req.user._id }).then(async intern => {
      if (intern && !intern.applicationCode) { intern.applicationCode = `SAI-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`; await intern.save(); }
      const folder = intern?.applicationCode || `USER-${String(req.user._id)}`;
      const target = path.join(uploadDirectory, folder);
      fs.mkdirSync(target, { recursive: true });
      req.documentFolder = folder;
      callback(null, target);
    }).catch(callback);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeName = `${crypto.randomUUID()}${extension}`;

    callback(null, safeName);
  }
});

const fileFilter = (_req, file, callback) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return callback(
      new Error('Only PDF, JPG and PNG files are allowed.')
    );
  }

  callback(null, true);
};

const documentUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

export default documentUpload;
