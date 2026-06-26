/**
 * Retrieval API Routes
 * POST /api/retrieve - Query patient medical history with RAG
 */

import express from 'express';
import { nasiko } from '../orchestrator/nasiko.js';
import { logger } from '../lib/logger.js';
import { APIError } from '../middleware/errorHandler.js';

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const { patientId, query, conversationHistory } = req.body;

    if (!patientId) {
      throw new APIError('patientId is required', 400);
    }

    if (!query) {
      throw new APIError('query is required', 400);
    }

    logger.info('[Retrieve Route] Processing query', {
      patientId,
      queryLength: query.length
    });

    // Execute retrieval agent via Nasiko
    const result = await nasiko.executeAgent('retrieval', {
      patientId,
      query,
      conversationHistory: conversationHistory || []
    }, {
      userId: req.user.uid,
      queriedAt: new Date().toISOString()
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
