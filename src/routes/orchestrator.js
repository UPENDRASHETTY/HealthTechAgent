/**
 * Orchestrator Status and Management Routes
 * GET /api/orchestrator/status - Get Nasiko orchestrator status
 * GET /api/orchestrator/agents - Get registered agents info
 * GET /api/orchestrator/workflows - Get defined workflows
 */

import express from 'express';
import { nasiko } from '../orchestrator/nasiko.js';
import { logger } from '../lib/logger.js';

const router = express.Router();

router.get('/status', (req, res) => {
  const status = nasiko.getStatus();
  res.status(200).json({
    success: true,
    orchestrator: 'Nasiko',
    version: '1.0.0',
    status
  });
});

router.get('/agents', (req, res) => {
  const agents = Array.from(nasiko.agents.keys()).map(name => ({
    name,
    status: nasiko.getAgentStatus(name)
  }));

  res.status(200).json({
    success: true,
    agents
  });
});

router.get('/workflows', (req, res) => {
  const workflows = Array.from(nasiko.workflows.keys());

  res.status(200).json({
    success: true,
    workflows
  });
});

export default router;
