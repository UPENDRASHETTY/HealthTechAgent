/**
 * Bootstrap Module
 * 
 * Initializes all services, agents, and workflows on server startup
 */

import { initializeAgents, defineWorkflows } from './agents.js';
import { initializeNutritionKB } from './nutrition-kb.js';
import { logger } from '../lib/logger.js';

export async function bootstrap() {
  logger.info('🚀 Starting MedSync AI Backend Bootstrap...');

  try {
    // Step 1: Initialize agents
    logger.info('[Bootstrap] Step 1: Initializing agents...');
    await initializeAgents();

    // Step 2: Define workflows
    logger.info('[Bootstrap] Step 2: Defining workflows...');
    defineWorkflows();

    // Step 3: Initialize nutrition knowledge base
    logger.info('[Bootstrap] Step 3: Initializing nutrition KB...');
    await initializeNutritionKB();

    logger.info('✅ Bootstrap complete! All systems ready.');

    return {
      success: true,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('❌ Bootstrap failed:', { error: error.message, stack: error.stack });
    throw error;
  }
}
