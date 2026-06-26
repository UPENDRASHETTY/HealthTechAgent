import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { logger } from './lib/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authMiddleware } from './middleware/auth.js';
import { bootstrap } from './init/bootstrap.js';

// Import routes
import anonymizeRouter from './routes/anonymize.js';
import retrieveRouter from './routes/retrieve.js';
import dietRouter from './routes/diet.js';
import uploadRouter from './routes/upload.js';
import orchestratorRouter from './routes/orchestrator.js';
import healthRouter from './routes/health.js';

dotenv.config();

// Bootstrap agents and workflows
bootstrap().catch(err => {
  logger.error('Failed to bootstrap application', { error: err });
  process.exit(1);
});

const app = express();
const PORT = process.env.PORT || 8080;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Health check (no auth required)
app.use('/health', healthRouter);

// Protected API routes
app.use('/api/anonymize', authMiddleware, anonymizeRouter);
app.use('/api/retrieve', authMiddleware, retrieveRouter);
app.use('/api/diet', authMiddleware, dietRouter);
app.use('/api/upload', authMiddleware, uploadRouter);
app.use('/api/orchestrator', authMiddleware, orchestratorRouter);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'MedSync AI Backend',
    version: '1.0.0',
    description: 'Medical Continuity Platform with AI Agents',
    agents: [
      '🔒 Agent 1: Anonymization',
      '🔍 Agent 2: Smart Retrieval',
      '🥗 Agent 3: Diet Substitution'
    ],
    orchestration: 'Nasiko Framework',
    googleServices: [
      'Gemini 2.5 Pro',
      'Vertex AI',
      'Document AI',
      'Cloud Storage',
      'Firestore',
      'Firebase Auth',
      'Cloud Logging',
      'Cloud Run'
    ]
  });
});

// Error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`🚀 MedSync AI Backend running on port ${PORT}`);
  logger.info(`📊 Environment: ${process.env.NODE_ENV}`);
  logger.info(`🔐 Auth: Firebase Auth enabled`);
  logger.info(`🤖 Agents: 3 agents orchestrated by Nasiko`);
});

export default app;
