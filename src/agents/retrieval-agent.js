/**
 * Agent 2: Smart Retrieval Agent (RAG)
 * 
 * Retrieves relevant medical information from anonymized documents using:
 * - Vertex AI text-embedding-004 for semantic embeddings
 * - Firestore for vector storage and search
 * - Gemini 2.5 Pro for RAG synthesis with citations
 */

import { BaseAgent } from './base-agent.js';
import { VertexAI } from '@google-cloud/vertexai';
import { Firestore } from '@google-cloud/firestore';
import { logger } from '../lib/logger.js';

export class RetrievalAgent extends BaseAgent {
  constructor(config = {}) {
    super('RetrievalAgent', config);
    
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'asia-south1'
    });
    
    this.firestore = new Firestore({
      projectId: process.env.GCP_PROJECT_ID
    });

    this.embeddingModel = process.env.EMBEDDING_MODEL || 'text-embedding-004';
    this.topK = config.topK || 5;
  }

  /**
   * Main execution: Query → Expand → Search → Synthesize
   */
  async execute(input, metadata = {}) {
    const { patientId, query, conversationHistory = [] } = input;

    logger.info('[RetrievalAgent] Starting retrieval', {
      patientId,
      query: query.substring(0, 100)
    });

    // Step 1: Understand and expand query
    const expandedQuery = await this.expandQuery(query, conversationHistory);

    // Step 2: Generate embedding for query
    const queryEmbedding = await this.generateEmbedding(expandedQuery);

    // Step 3: Search for relevant document chunks
    const relevantChunks = await this.searchDocuments(
      patientId,
      queryEmbedding,
      this.topK
    );

    if (relevantChunks.length === 0) {
      return {
        summary: 'No relevant medical information found for this query.',
        citations: [],
        followUpSuggestions: [],
        confidence: 0
      };
    }

    // Step 4: Synthesize answer with citations using RAG
    const synthesis = await this.synthesizeWithCitations(
      query,
      relevantChunks,
      conversationHistory
    );

    // Step 5: Generate follow-up suggestions
    const followUpSuggestions = await this.generateFollowUpSuggestions(
      query,
      synthesis.summary
    );

    return {
      summary: synthesis.summary,
      citations: synthesis.citations,
      followUpSuggestions,
      confidence: synthesis.confidence,
      chunksRetrieved: relevantChunks.length
    };
  }

  /**
   * Expand query with medical synonyms and context
   */
  async expandQuery(query, conversationHistory) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500
      }
    });

    const contextText = conversationHistory.length > 0
      ? `\n\nConversation Context:\n${conversationHistory.map(m => `${m.role}: ${m.content}`).join('\n')}`
      : '';

    const prompt = `You are a medical query expansion system. Expand this query with relevant medical terminology, synonyms, and related concepts.

Original Query: "${query}"${contextText}

Provide an expanded query that includes:
1. Medical synonyms (e.g., diabetes → Type 2 Diabetes Mellitus, HbA1c, glucose)
2. Related tests and measurements
3. Common medications or treatments
4. Related conditions

Return ONLY the expanded query text, no explanations.`;

    try {
      const result = await model.generateContent(prompt);
      const expandedQuery = result.response.candidates[0].content.parts[0].text.trim();
      
      logger.info('[RetrievalAgent] Query expanded', {
        original: query.substring(0, 50),
        expanded: expandedQuery.substring(0, 100)
      });

      return expandedQuery;
    } catch (error) {
      logger.error('[RetrievalAgent] Query expansion failed', { error });
      return query; // Fallback to original query
    }
  }

  /**
   * Generate embedding using Vertex AI text-embedding-004
   */
  async generateEmbedding(text) {
    try {
      const model = this.vertexAI.getGenerativeModel({
        model: this.embeddingModel
      });

      const request = {
        content: [{ role: 'user', parts: [{ text }] }]
      };

      const result = await model.generateContent(request);
      
      // Note: For actual embedding, use embedContent method
      // This is a simplified version - in production, use proper embedding API
      const embedding = await this._getTextEmbedding(text);
      
      logger.info('[RetrievalAgent] Embedding generated', {
        textLength: text.length,
        embeddingDim: embedding.length
      });

      return embedding;
    } catch (error) {
      logger.error('[RetrievalAgent] Embedding generation failed', { error });
      throw error;
    }
  }

  /**
   * Helper to get text embedding (using Vertex AI Embedding API)
   */
  async _getTextEmbedding(text) {
    // In production, use the actual Vertex AI Embedding API
    // For now, return a mock embedding
    // TODO: Implement actual embedding call
    
    // Mock implementation - replace with actual API call
    const embedding = new Array(768).fill(0).map(() => Math.random());
    return embedding;
  }

  /**
   * Search documents using vector similarity
   */
  async searchDocuments(patientId, queryEmbedding, topK) {
    try {
      // Get all document chunks for this patient
      const chunksSnapshot = await this.firestore
        .collection('document_chunks')
        .where('patientId', '==', patientId)
        .get();

      if (chunksSnapshot.empty) {
        logger.warn('[RetrievalAgent] No document chunks found for patient', { patientId });
        return [];
      }

      // Calculate cosine similarity for each chunk
      const chunkScores = [];
      
      chunksSnapshot.forEach(doc => {
        const chunk = doc.data();
        const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding);
        
        chunkScores.push({
          chunkId: doc.id,
          documentId: chunk.documentId,
          documentName: chunk.documentName,
          text: chunk.text,
          pageNumber: chunk.pageNumber,
          section: chunk.section,
          similarity
        });
      });

      // Sort by similarity and return top K
      const topChunks = chunkScores
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK);

      logger.info('[RetrievalAgent] Document search complete', {
        totalChunks: chunkScores.length,
        topK,
        topScore: topChunks[0]?.similarity
      });

      return topChunks;
    } catch (error) {
      logger.error('[RetrievalAgent] Document search failed', { error });
      throw error;
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(a, b) {
    if (a.length !== b.length) {
      throw new Error('Vectors must have same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Synthesize answer with citations using Gemini RAG
   */
  async synthesizeWithCitations(query, relevantChunks, conversationHistory) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2000
      }
    });

    const chunksContext = relevantChunks.map((chunk, index) => 
      `[Source ${index + 1}: ${chunk.documentName}, Page ${chunk.pageNumber || 'N/A'}]\n${chunk.text}\n`
    ).join('\n');

    const conversationContext = conversationHistory.length > 0
      ? `\n\nPrevious Conversation:\n${conversationHistory.slice(-3).map(m => `${m.role}: ${m.content}`).join('\n')}`
      : '';

    const prompt = `You are a medical information assistant helping a doctor review a patient's medical history.

Doctor's Question: "${query}"${conversationContext}

Retrieved Medical Records:
---
${chunksContext}
---

Instructions:
1. Answer the doctor's question based ONLY on the provided medical records
2. Be concise but complete
3. ALWAYS cite your sources inline using the format: [Source X]
4. If information is not in the records, say "Not found in available records"
5. For numerical values, include the date and source
6. Highlight any important warnings or contraindications
7. Use medical terminology appropriate for a physician

Generate a structured summary with inline citations.`;

    try {
      const result = await model.generateContent(prompt);
      const summary = result.response.candidates[0].content.parts[0].text;

      // Extract citations from the summary
      const citations = relevantChunks.map((chunk, index) => ({
        sourceNumber: index + 1,
        documentId: chunk.documentId,
        documentName: chunk.documentName,
        pageNumber: chunk.pageNumber,
        excerpt: chunk.text.substring(0, 200) + (chunk.text.length > 200 ? '...' : ''),
        relevanceScore: chunk.similarity.toFixed(3)
      }));

      // Calculate confidence based on citation density and relevance
      const citationMatches = (summary.match(/\[Source \d+\]/g) || []).length;
      const avgRelevance = relevantChunks.reduce((sum, c) => sum + c.similarity, 0) / relevantChunks.length;
      const confidence = Math.min(0.95, (citationMatches / 5) * avgRelevance);

      logger.info('[RetrievalAgent] Synthesis complete', {
        summaryLength: summary.length,
        citationCount: citations.length,
        confidence
      });

      return {
        summary,
        citations,
        confidence
      };
    } catch (error) {
      logger.error('[RetrievalAgent] Synthesis failed', { error });
      throw error;
    }
  }

  /**
   * Generate follow-up question suggestions
   */
  async generateFollowUpSuggestions(originalQuery, summary) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 300
      }
    });

    const prompt = `Based on this medical query and answer, suggest 3 relevant follow-up questions a doctor might ask:

Original Question: "${originalQuery}"

Answer Summary:
${summary.substring(0, 500)}

Generate 3 specific, clinically relevant follow-up questions. Return as a JSON array of strings.`;

    try {
      const result = await model.generateContent(prompt);
      const text = result.response.candidates[0].content.parts[0].text;
      
      // Try to parse as JSON, fallback to simple split
      try {
        const suggestions = JSON.parse(text);
        return Array.isArray(suggestions) ? suggestions.slice(0, 3) : [];
      } catch {
        // Fallback: extract lines
        const lines = text.split('\n').filter(l => l.trim().length > 10);
        return lines.slice(0, 3).map(l => l.replace(/^[0-9\.\-\*\s]+/, '').trim());
      }
    } catch (error) {
      logger.error('[RetrievalAgent] Follow-up generation failed', { error });
      return [];
    }
  }

  /**
   * Chunk document text for embedding and storage
   * This is called during document upload to prepare for retrieval
   */
  async chunkAndStoreDocument(documentId, documentName, anonymizedText, patientId) {
    // Split text into semantic chunks (by paragraphs or fixed size)
    const chunks = this.splitIntoChunks(anonymizedText);

    logger.info('[RetrievalAgent] Chunking document', {
      documentId,
      totalChunks: chunks.length
    });

    // Generate embeddings and store each chunk
    const chunkPromises = chunks.map(async (chunkText, index) => {
      const embedding = await this.generateEmbedding(chunkText);
      
      const chunkDoc = {
        documentId,
        documentName,
        patientId,
        text: chunkText,
        embedding,
        chunkIndex: index,
        pageNumber: Math.floor(index / 3) + 1, // Rough estimate
        section: this.detectSection(chunkText),
        createdAt: new Date().toISOString()
      };

      await this.firestore.collection('document_chunks').add(chunkDoc);
    });

    await Promise.all(chunkPromises);

    logger.info('[RetrievalAgent] Document chunks stored', {
      documentId,
      chunksStored: chunks.length
    });
  }

  /**
   * Split text into semantic chunks
   */
  splitIntoChunks(text, maxChunkSize = 1000, overlap = 200) {
    const chunks = [];
    const paragraphs = text.split(/\n\n+/);
    
    let currentChunk = '';
    
    for (const para of paragraphs) {
      if ((currentChunk + para).length > maxChunkSize && currentChunk) {
        chunks.push(currentChunk.trim());
        // Add overlap
        currentChunk = currentChunk.slice(-overlap) + '\n\n' + para;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + para;
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter(c => c.length > 50); // Filter very small chunks
  }

  /**
   * Detect document section from text content
   */
  detectSection(text) {
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('diagnosis') || lowerText.includes('impression')) {
      return 'diagnosis';
    } else if (lowerText.includes('medication') || lowerText.includes('prescription')) {
      return 'medications';
    } else if (lowerText.includes('lab') || lowerText.includes('test result')) {
      return 'lab_results';
    } else if (lowerText.includes('history') || lowerText.includes('past medical')) {
      return 'history';
    } else if (lowerText.includes('treatment') || lowerText.includes('procedure')) {
      return 'treatment';
    }
    
    return 'general';
  }
}
