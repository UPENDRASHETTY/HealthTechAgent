/**
 * File Upload Routes
 * POST /api/upload - Upload and process medical document (anonymization + chunking)
 */

import express from 'express';
import multer from 'multer';
import { nasiko } from '../orchestrator/nasiko.js';
import { logger } from '../lib/logger.js';
import { APIError } from '../middleware/errorHandler.js';

const router = express.Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'text/plain'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new APIError('Invalid file type. Allowed: PDF, JPEG, PNG, TXT', 400));
    }
  }
});

router.post('/', upload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new APIError('No document file provided', 400);
    }

    const { patientId, documentType, redactionLevel = 'strict' } = req.body;

    if (!patientId) {
      throw new APIError('patientId is required', 400);
    }

    logger.info('[Upload Route] Processing upload', {
      fileName: req.file.originalname,
      patientId,
      documentType,
      size: req.file.size
    });

    // Execute upload workflow (anonymization + chunking for retrieval)
    const result = await nasiko.executeWorkflow('document-upload', {
      documentBuffer: req.file.buffer,
      documentName: req.file.originalname,
      patientId,
      documentType,
      redactionLevel
    }, {
      userId: req.user.uid,
      uploadedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Document uploaded and processed successfully',
      data: result.result,
      workflowId: result.workflowId,
      duration: result.duration
    });
  } catch (error) {
    next(error);
  }
});

export default router;
