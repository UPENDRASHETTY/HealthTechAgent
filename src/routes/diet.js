/**
 * Diet Substitution API Routes
 * POST /api/diet/substitute - Get diet substitutions
 */

import express from 'express';
import { nasiko } from '../orchestrator/nasiko.js';
import { logger } from '../lib/logger.js';
import { APIError } from '../middleware/errorHandler.js';

const router = express.Router();

router.post('/substitute', async (req, res, next) => {
  try {
    const { patientId, originalPlan, constraints } = req.body;

    if (!patientId) {
      throw new APIError('patientId is required', 400);
    }

    if (!originalPlan) {
      throw new APIError('originalPlan is required', 400);
    }

    logger.info('[Diet Route] Processing substitution request', {
      patientId,
      planLength: originalPlan.length,
      constraints: constraints || {}
    });

    // Execute diet substitution agent via Nasiko
    const result = await nasiko.executeAgent('diet', {
      patientId,
      originalPlan,
      constraints: constraints || {}
    }, {
      userId: req.user.uid,
      requestedAt: new Date().toISOString()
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
