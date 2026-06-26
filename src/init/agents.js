/**
 * Agent Initialization and Registration
 * 
 * This module initializes all agents and registers them with the Nasiko orchestrator
 */

import { nasiko } from '../orchestrator/nasiko.js';
import { AnonymizationAgent } from '../agents/anonymization-agent.js';
import { RetrievalAgent } from '../agents/retrieval-agent.js';
import { DietSubstitutionAgent } from '../agents/diet-substitution-agent.js';
import { logger } from '../lib/logger.js';

/**
 * Initialize and register all agents
 */
export async function initializeAgents() {
  logger.info('[Agent Init] Initializing MedSync AI agents...');

  try {
    // Create agent instances
    const anonymizationAgent = new AnonymizationAgent({
      name: 'AnonymizationAgent',
      version: '1.0.0'
    });

    const retrievalAgent = new RetrievalAgent({
      name: 'RetrievalAgent',
      version: '1.0.0',
      topK: 5
    });

    const dietAgent = new DietSubstitutionAgent({
      name: 'DietSubstitutionAgent',
      version: '1.0.0'
    });

    // Register agents with Nasiko orchestrator
    nasiko.registerAgent('anonymization', anonymizationAgent);
    nasiko.registerAgent('retrieval', retrievalAgent);
    nasiko.registerAgent('diet', dietAgent);

    logger.info('[Agent Init] ✅ All agents registered successfully');
    logger.info('[Agent Init] Registered agents:', {
      agents: Array.from(nasiko.agents.keys())
    });

    return {
      anonymizationAgent,
      retrievalAgent,
      dietAgent
    };
  } catch (error) {
    logger.error('[Agent Init] Failed to initialize agents:', { error });
    throw error;
  }
}

/**
 * Define workflows for multi-agent orchestration
 */
export function defineWorkflows() {
  logger.info('[Workflow Init] Defining workflows...');

  // Workflow 1: Document Upload (Anonymization + Chunking for Retrieval)
  nasiko.defineWorkflow('document-upload', {
    name: 'Document Upload and Processing',
    description: 'Anonymize document and create chunks for retrieval',
    steps: [
      {
        name: 'anonymize',
        type: 'agent',
        agentName: 'anonymization',
        inputMapping: (context) => context.input
      },
      {
        name: 'chunk-and-embed',
        type: 'agent',
        agentName: 'retrieval',
        inputMapping: (context) => ({
          documentId: context.results.anonymize.anonymizedDocId,
          documentName: context.input.documentName,
          anonymizedText: context.results.anonymize.anonymizedText,
          patientId: context.input.patientId,
          operation: 'chunk-and-store'
        })
      }
    ]
  });

  // Workflow 2: Complete Patient Onboarding
  nasiko.defineWorkflow('patient-onboarding', {
    name: 'Patient Onboarding',
    description: 'Process multiple documents for a new patient',
    steps: [
      {
        name: 'process-documents',
        type: 'parallel',
        agents: [
          {
            name: 'anonymize-doc1',
            agentName: 'anonymization',
            inputMapping: (context) => ({
              documentBuffer: context.input.documents[0].buffer,
              documentName: context.input.documents[0].name,
              patientId: context.input.patientId,
              redactionLevel: 'strict'
            })
          },
          {
            name: 'anonymize-doc2',
            agentName: 'anonymization',
            inputMapping: (context) => ({
              documentBuffer: context.input.documents[1]?.buffer,
              documentName: context.input.documents[1]?.name,
              patientId: context.input.patientId,
              redactionLevel: 'strict'
            })
          }
        ]
      }
    ]
  });

  // Workflow 3: Smart Medical Consultation
  nasiko.defineWorkflow('medical-consultation', {
    name: 'Smart Medical Consultation',
    description: 'Answer doctor query + provide diet recommendations',
    steps: [
      {
        name: 'retrieve-history',
        type: 'agent',
        agentName: 'retrieval',
        inputMapping: (context) => ({
          patientId: context.input.patientId,
          query: context.input.doctorQuery
        })
      },
      {
        name: 'diet-recommendation',
        type: 'conditional',
        condition: (context) => context.input.includeDietPlan === true,
        thenSteps: [
          {
            name: 'generate-diet',
            type: 'agent',
            agentName: 'diet',
            inputMapping: (context) => ({
              patientId: context.input.patientId,
              originalPlan: context.input.dietPlan,
              constraints: context.input.dietConstraints || {}
            })
          }
        ]
      }
    ]
  });

  logger.info('[Workflow Init] ✅ Workflows defined successfully');
  logger.info('[Workflow Init] Available workflows:', {
    workflows: Array.from(nasiko.workflows.keys())
  });
}
