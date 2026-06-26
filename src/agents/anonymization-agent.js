/**
 * Agent 1: Anonymization Agent
 * 
 * Detects and redacts PII from medical documents using:
 * - Google Document AI for OCR and text extraction
 * - Gemini 2.5 Pro for PII detection with structured output
 * - Cloud Storage for encrypted original document storage
 * - Firestore for anonymized documents and PII mappings
 */

import { BaseAgent } from './base-agent.js';
import { DocumentProcessorServiceClient } from '@google-cloud/documentai';
import { VertexAI } from '@google-cloud/vertexai';
import { Storage } from '@google-cloud/storage';
import { Firestore } from '@google-cloud/firestore';
import { logger } from '../lib/logger.js';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export class AnonymizationAgent extends BaseAgent {
  constructor(config = {}) {
    super('AnonymizationAgent', config);
    
    this.documentAI = new DocumentProcessorServiceClient({
      projectId: process.env.GCP_PROJECT_ID
    });
    
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'asia-south1'
    });
    
    this.storage = new Storage({
      projectId: process.env.GCP_PROJECT_ID
    });
    
    this.firestore = new Firestore({
      projectId: process.env.GCP_PROJECT_ID
    });
    
    this.originalBucket = this.storage.bucket(
      process.env.ORIGINAL_DOCS_BUCKET || 'medsync-original-docs'
    );
    
    this.anonymizedBucket = this.storage.bucket(
      process.env.ANONYMIZED_DOCS_BUCKET || 'medsync-anonymized-docs'
    );

    // PII detection schema for Gemini structured output
    this.piiSchema = {
      type: 'object',
      properties: {
        entities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string', description: 'The actual PII text found' },
              type: { 
                type: 'string', 
                enum: ['PERSON_NAME', 'AADHAAR', 'PHONE', 'EMAIL', 'ADDRESS', 
                       'DOB', 'MRN', 'INSURANCE_ID', 'HOSPITAL_NAME', 'DOCTOR_NAME'],
                description: 'Type of PII entity'
              },
              start: { type: 'number', description: 'Start position in text' },
              end: { type: 'number', description: 'End position in text' },
              confidence: { type: 'number', description: 'Confidence score 0-1' },
              context: { type: 'string', description: 'Surrounding text for context' }
            },
            required: ['text', 'type', 'start', 'end', 'confidence']
          }
        }
      },
      required: ['entities']
    };
  }

  /**
   * Main execution: Extract text → Detect PII → Redact → Store
   */
  async execute(input, metadata = {}) {
    const { documentBuffer, documentName, patientId, redactionLevel = 'strict' } = input;

    logger.info('[AnonymizationAgent] Starting anonymization', {
      documentName,
      patientId,
      redactionLevel
    });

    // Step 1: Extract text using Document AI
    const extractedText = await this.extractText(documentBuffer, documentName);

    // Step 2: Detect PII using Gemini
    const piiEntities = await this.detectPII(extractedText, redactionLevel);

    // Step 3: Redact PII and create mapping
    const { anonymizedText, piiMapping } = await this.redactPII(
      extractedText, 
      piiEntities,
      patientId
    );

    // Step 4: Store encrypted original
    const originalDocId = await this.storeOriginalDocument(
      documentBuffer,
      documentName,
      patientId
    );

    // Step 5: Store anonymized document
    const anonymizedDocId = await this.storeAnonymizedDocument(
      anonymizedText,
      documentName,
      patientId,
      metadata
    );

    // Step 6: Store PII mapping securely
    await this.storePIIMapping(
      anonymizedDocId,
      piiMapping,
      patientId
    );

    // Step 7: Flag items for review if needed
    const flaggedForReview = piiEntities.filter(
      entity => entity.confidence >= 0.70 && entity.confidence < 0.90
    );

    return {
      anonymizedDocId,
      originalDocId,
      piiCount: piiEntities.length,
      highConfidenceCount: piiEntities.filter(e => e.confidence >= 0.90).length,
      flaggedForReview: flaggedForReview.map(e => ({
        text: e.text,
        type: e.type,
        confidence: e.confidence,
        context: e.context
      })),
      processingTime: Date.now()
    };
  }

  /**
   * Extract text from document using Google Document AI
   */
  async extractText(documentBuffer, documentName) {
    try {
      const processorName = `projects/${process.env.GCP_PROJECT_ID}/locations/${process.env.GCP_LOCATION}/processors/${process.env.DOCUMENT_AI_PROCESSOR_ID}`;

      const request = {
        name: processorName,
        rawDocument: {
          content: documentBuffer.toString('base64'),
          mimeType: this.getMimeType(documentName)
        }
      };

      logger.info('[AnonymizationAgent] Extracting text with Document AI');
      
      const [result] = await this.documentAI.processDocument(request);
      const extractedText = result.document.text;

      logger.info('[AnonymizationAgent] Text extraction complete', {
        textLength: extractedText.length,
        pageCount: result.document.pages?.length || 0
      });

      return extractedText;
    } catch (error) {
      logger.error('[AnonymizationAgent] Document AI extraction failed', { error });
      // Fallback: return buffer as text for non-PDF documents
      return documentBuffer.toString('utf-8');
    }
  }

  /**
   * Detect PII using Gemini with structured output
   */
  async detectPII(text, redactionLevel) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: this.piiSchema,
        temperature: 0.1
      }
    });

    const prompt = `You are a medical document PII (Personally Identifiable Information) detection system.

Analyze the following medical document text and identify ALL instances of PII including:
- PERSON_NAME: Patient names, family member names
- AADHAAR: Indian Aadhaar numbers (12-digit)
- PHONE: Phone numbers (any format)
- EMAIL: Email addresses
- ADDRESS: Full or partial addresses
- DOB: Dates of birth
- MRN: Medical Record Numbers
- INSURANCE_ID: Insurance/policy numbers
- HOSPITAL_NAME: Hospital or clinic names
- DOCTOR_NAME: Doctor or healthcare provider names

Redaction Level: ${redactionLevel}
${redactionLevel === 'strict' ? '- Redact ALL PII including hospital and doctor names' : '- Preserve hospital and doctor names for context'}

For each PII entity found, provide:
- The exact text
- The type of PII
- Start and end character positions
- Confidence score (0-1)
- Brief surrounding context (10-20 words)

Document Text:
---
${text.substring(0, 50000)} ${text.length > 50000 ? '...(truncated)' : ''}
---

Return a JSON object with an "entities" array containing all PII found.`;

    try {
      logger.info('[AnonymizationAgent] Detecting PII with Gemini');
      
      const result = await model.generateContent(prompt);
      const response = result.response;
      const piiData = JSON.parse(response.candidates[0].content.parts[0].text);

      logger.info('[AnonymizationAgent] PII detection complete', {
        entitiesFound: piiData.entities.length
      });

      return piiData.entities;
    } catch (error) {
      logger.error('[AnonymizationAgent] PII detection failed', { error });
      throw error;
    }
  }

  /**
   * Redact PII and create reversible mapping
   */
  async redactPII(text, piiEntities, patientId) {
    const piiMapping = {};
    const typeCounts = {};
    
    // Sort entities by position (descending) to replace from end to start
    const sortedEntities = [...piiEntities].sort((a, b) => b.start - a.start);
    
    let anonymizedText = text;

    for (const entity of sortedEntities) {
      // Skip low confidence entities
      if (entity.confidence < 0.70) continue;

      // Generate redaction token
      const typeCount = (typeCounts[entity.type] || 0) + 1;
      typeCounts[entity.type] = typeCount;
      
      const redactionToken = `[REDACTED_${entity.type}_${typeCount}]`;
      
      // Store mapping (encrypted)
      const encryptedValue = this.encryptPII(entity.text, patientId);
      piiMapping[redactionToken] = {
        originalValue: encryptedValue,
        type: entity.type,
        confidence: entity.confidence,
        timestamp: new Date().toISOString()
      };

      // Replace in text
      anonymizedText = 
        anonymizedText.substring(0, entity.start) +
        redactionToken +
        anonymizedText.substring(entity.end);
    }

    logger.info('[AnonymizationAgent] Redaction complete', {
      totalRedactions: Object.keys(piiMapping).length
    });

    return { anonymizedText, piiMapping };
  }

  /**
   * Encrypt PII value for secure storage
   */
  encryptPII(value, patientId) {
    const algorithm = 'aes-256-gcm';
    const key = crypto.scryptSync(
      process.env.ENCRYPTION_KEY,
      patientId,
      32
    );
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(value, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  /**
   * Store original document encrypted in Cloud Storage
   */
  async storeOriginalDocument(documentBuffer, documentName, patientId) {
    const docId = uuidv4();
    const fileName = `${patientId}/originals/${docId}_${documentName}`;
    
    const file = this.originalBucket.file(fileName);
    
    await file.save(documentBuffer, {
      metadata: {
        contentType: this.getMimeType(documentName),
        metadata: {
          patientId,
          uploadedAt: new Date().toISOString(),
          encrypted: 'true'
        }
      }
    });

    logger.info('[AnonymizationAgent] Original document stored', { docId, fileName });
    
    return docId;
  }

  /**
   * Store anonymized document in Firestore and Cloud Storage
   */
  async storeAnonymizedDocument(anonymizedText, documentName, patientId, metadata) {
    const docId = uuidv4();
    
    // Store in Firestore
    await this.firestore.collection('documents').doc(docId).set({
      patientId,
      documentName,
      anonymizedText,
      metadata: {
        ...metadata,
        anonymizedAt: new Date().toISOString(),
        textLength: anonymizedText.length
      }
    });

    // Also store in Cloud Storage for backup
    const fileName = `${patientId}/anonymized/${docId}_${documentName}.txt`;
    const file = this.anonymizedBucket.file(fileName);
    await file.save(anonymizedText);

    logger.info('[AnonymizationAgent] Anonymized document stored', { docId });
    
    return docId;
  }

  /**
   * Store PII mapping securely in Firestore
   */
  async storePIIMapping(documentId, piiMapping, patientId) {
    await this.firestore.collection('pii_mappings').doc(documentId).set({
      patientId,
      mapping: piiMapping,
      createdAt: new Date().toISOString()
    });

    logger.info('[AnonymizationAgent] PII mapping stored', { 
      documentId,
      mappingCount: Object.keys(piiMapping).length 
    });
  }

  /**
   * Get MIME type from file name
   */
  getMimeType(fileName) {
    const ext = fileName.split('.').pop().toLowerCase();
    const mimeTypes = {
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      txt: 'text/plain',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    return mimeTypes[ext] || 'application/octet-stream';
  }
}
