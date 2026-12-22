
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';

import Document from '../models/document.js';
import documentUpload from '../middleware/documentUpload.js';
import { protect } from '../middleware/auth.js';
import Intern from '../models/Intern.js';

const router = express.Router();

const uploadDirectory = path.resolve('private_uploads');

const allowedTypes = [
  'institution_id',
  'government_id',
  'bonafide',
  'resume',
  'noc',
  'other'
];

const storedPath = (document) => document.storageFolder && document.storageFolder !== 'legacy'
  ? path.join(uploadDirectory, path.basename(document.storageFolder), path.basename(document.storedName))
  : path.join(uploadDirectory, path.basename(document.storedName));

const isAdminOrSupervisor = (user) => ['admin', 'supervisor'].includes(user?.role);
const canAccessDocument = async (document, user) => {
  if (user.role === 'admin') return true;
  if (document.uploadedBy.toString() === user._id.toString()) return true;
  if (user.role !== 'supervisor') return false;
  const intern = await Intern.findOne({ user: document.uploadedBy, supervisor: user._id }).select('_id');
  return Boolean(intern);
};

// Upload or replace a document
router.post(
  '/',
  protect,
  documentUpload.single('file'),
  async (req, res, next) => {
    let newFilePath;

    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'Please select a document.'
        });
      }

      newFilePath = req.file.path;

      const { documentType } = req.body;

      if (!allowedTypes.includes(documentType)) {
        await fs.unlink(newFilePath).catch(() => {});

        return res.status(400).json({
          message: 'Invalid document type.'
        });
      }

      const existing = await Document.findOne({
        uploadedBy: req.user._id,
        documentType
      });

      if (existing) {
        await fs.unlink(
          storedPath(existing)
        ).catch(() => {});

        existing.originalName = req.file.originalname;
        existing.storageFolder = req.documentFolder || 'legacy';
        existing.storedName = req.file.filename;
        existing.mimeType = req.file.mimetype;
        existing.size = req.file.size;
        existing.status = 'pending';
        existing.reviewComment = '';
        existing.reviewedBy = null;
        existing.reviewedAt = null;

        await existing.save();

        return res.json({
          message: 'Document replaced successfully.',
          document: existing
        });
      }

      const document = await Document.create({
        uploadedBy: req.user._id,
        documentType,
        originalName: req.file.originalname,
        storedName: req.file.filename,
        storageFolder: req.documentFolder || 'legacy',
        mimeType: req.file.mimetype,
        size: req.file.size
      });

      return res.status(201).json({
        message: 'Document uploaded successfully.',
        document
      });
    } catch (error) {
      if (newFilePath) {
        await fs.unlink(newFilePath).catch(() => {});
      }

      next(error);
    }
  }
);

// Interns see their own documents, supervisors see assigned interns, and admins see all.
// Admins can use ?userId=... to filter the list to one intern.
router.get('/', protect, async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role === 'admin') {
      if (req.query.userId) {
        filter.uploadedBy = req.query.userId;
      }
    } else if (req.user.role === 'supervisor') {
      const assigned = await Intern.find({ supervisor: req.user._id }).distinct('user');
      filter.uploadedBy = { $in: assigned };
    } else {
      filter.uploadedBy = req.user._id;
    }

    const documents = await Document.find(filter)
      .populate('uploadedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    const userIds = documents
      .map((document) => document.uploadedBy?._id?.toString())
      .filter(Boolean);
    const interns = await Intern.find({ user: { $in: userIds } })
      .select('user fullName applicationCode')
      .lean();
    const internsByUserId = new Map(
      interns.map((intern) => [intern.user.toString(), intern])
    );

    res.json({
      documents: documents.map((document) => {
        const intern = internsByUserId.get(
          document.uploadedBy?._id?.toString()
        );

        return {
          ...document.toObject(),
          intern: intern
            ? {
                _id: intern._id,
                fullName: intern.fullName,
                applicationCode: intern.applicationCode
              }
            : null
        };
      })
    });
  } catch (error) {
    next(error);
  }
});

// Admin/supervisor review
router.patch('/:id/review', protect, async (req, res, next) => {
  try {
    if (!isAdminOrSupervisor(req.user)) {
      return res.status(403).json({
        message: 'You are not allowed to review documents.'
      });
    }

    const { status, reviewComment = '' } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be approved or rejected.'
      });
    }

    if (status === 'rejected' && !reviewComment.trim()) {
      return res.status(400).json({
        message: 'Please provide a rejection reason.'
      });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found.' });
    }
    if (!(await canAccessDocument(document, req.user))) return res.sendStatus(403);

    document.status = status;
    document.reviewComment = reviewComment.trim();
    document.reviewedBy = req.user._id;
    document.reviewedAt = new Date();

    await document.save();

    res.json({
      message: `Document ${status}.`,
      document
    });
  } catch (error) {
    next(error);
  }
});

// Secure preview/download
router.get('/:id/file', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        message: 'Document not found.'
      });
    }

    const isOwner =
      document.uploadedBy.toString() === req.user._id.toString();

    if (!isOwner && !(await canAccessDocument(document, req.user))) return res.status(403).json({ message: 'Access denied.' });

    const filePath = storedPath(document);

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', document.mimeType);

    const disposition = req.query.download === 'true'
      ? 'attachment'
      : 'inline';

    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename*=UTF-8''${encodeURIComponent(document.originalName)}`
    );

    res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    next(error);
  }
});

// Delete a document: owner can delete only while pending/rejected;
// admins and supervisors can delete any document.
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        message: 'Document not found.'
      });
    }

    const isOwner =
      document.uploadedBy.toString() === req.user._id.toString();

    if (req.user.role !== 'admin' && (!(await canAccessDocument(document, req.user)) || (isOwner && document.status === 'approved'))) {
      return res.status(403).json({
        message: 'You cannot delete this document.'
      });
    }

    await fs.unlink(
      storedPath(document)
    ).catch(() => {});

    await document.deleteOne();

    res.json({ message: 'Document deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

export default router;
