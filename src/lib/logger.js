import winston from 'winston';
import { Logging } from '@google-cloud/logging';

const gcpLogging = new Logging({
  projectId: process.env.GCP_PROJECT_ID
});

const gcpLog = gcpLogging.log('medsync-ai');

// Custom transport for Google Cloud Logging
class GCPTransport extends winston.Transport {
  constructor(opts) {
    super(opts);
  }

  log(info, callback) {
    setImmediate(() => {
      const metadata = {
        resource: { type: 'cloud_run_revision' },
        severity: info.level.toUpperCase()
      };

      const entry = gcpLog.entry(metadata, {
        message: info.message,
        ...info
      });

      gcpLog.write(entry).catch(err => {
        console.error('Failed to write to Cloud Logging:', err);
      });
    });

    callback();
  }
}

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'medsync-ai-backend' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // Add GCP transport in production
    ...(process.env.NODE_ENV === 'production' ? [new GCPTransport()] : [])
  ]
});
