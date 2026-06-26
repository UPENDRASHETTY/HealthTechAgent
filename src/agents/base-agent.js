/**
 * BaseAgent - Abstract base class for all MedSync AI agents
 * 
 * Provides common functionality:
 * - Logging
 * - Error handling
 * - Metrics collection
 * - State management
 */

import { logger } from '../lib/logger.js';

export class BaseAgent {
  constructor(name, config = {}) {
    this.name = name;
    this.config = config;
    this.metrics = {
      totalExecutions: 0,
      successCount: 0,
      failureCount: 0,
      totalDuration: 0
    };
  }

  /**
   * Execute the agent - to be implemented by subclasses
   */
  async execute(input, metadata = {}) {
    throw new Error('execute() must be implemented by subclass');
  }

  /**
   * Wrapper for execute with logging and metrics
   */
  async run(input, metadata = {}) {
    const startTime = Date.now();
    this.metrics.totalExecutions++;

    logger.info(`[${this.name}] Starting execution`, { input, metadata });

    try {
      const result = await this.execute(input, metadata);
      
      const duration = Date.now() - startTime;
      this.metrics.successCount++;
      this.metrics.totalDuration += duration;

      logger.info(`[${this.name}] Execution successful`, {
        duration,
        resultSize: JSON.stringify(result).length
      });

      return {
        success: true,
        result,
        metadata: {
          agentName: this.name,
          duration,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.metrics.failureCount++;

      logger.error(`[${this.name}] Execution failed`, {
        error: error.message,
        stack: error.stack,
        duration
      });

      throw error;
    }
  }

  /**
   * Get agent metrics
   */
  getMetrics() {
    const avgDuration = this.metrics.totalExecutions > 0
      ? Math.round(this.metrics.totalDuration / this.metrics.totalExecutions)
      : 0;

    const successRate = this.metrics.totalExecutions > 0
      ? ((this.metrics.successCount / this.metrics.totalExecutions) * 100).toFixed(2)
      : 0;

    return {
      name: this.name,
      totalExecutions: this.metrics.totalExecutions,
      successCount: this.metrics.successCount,
      failureCount: this.metrics.failureCount,
      successRate: `${successRate}%`,
      averageDuration: `${avgDuration}ms`
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics() {
    this.metrics = {
      totalExecutions: 0,
      successCount: 0,
      failureCount: 0,
      totalDuration: 0
    };
  }

  /**
   * Validate input schema
   */
  validateInput(input, schema) {
    // Use Zod or similar for validation
    // For now, basic checks
    if (!input) {
      throw new Error('Input is required');
    }
    return true;
  }
}
