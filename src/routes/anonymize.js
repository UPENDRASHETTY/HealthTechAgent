/**
 * Anonymization API Routes
 * POST /api/anonymize - Process and anonymize a medical document
 */

import express from 'express';
import multer from 'multer';
import { nasiko } from '../orchestrator/nasiko.js';
import { logger } from '../lib/logger.js';
import { APIError } from '../middleware/errorHandler.js';

const router = express.Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

router.post('/', upload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new APIError('No document file provided', 400);
    }

    const { patientId, redactionLevel = 'strict' } = req.body;

    if (!patientId) {
      throw new APIError('patientId is required', 400);
    }

    logger.info('[Anonymize Route] Processing request', {
      fileName: req.file.originalname,
      patientId,
      size: req.file.size
    });

    // Execute anonymization agent via Nasiko
    const result = await nasiko.executeAgent('anonymization', {
      documentBuffer: req.file.buffer,
      documentName: req.file.originalname,
      patientId,
      redactionLevel
    }, {
      userId: req.user.uid,
      uploadedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      data: result.result,
      taskId: result.taskId,
      duration: result.duration
    });
  } catch (error) {
    next(error);
  }
});

export default router;
