# 🎭 Nasiko Orchestration Framework

## Overview

**Nasiko** is a lightweight, purpose-built agent orchestration framework for MedSync AI. It manages the lifecycle, execution, and coordination of multiple specialized AI agents.

## Core Concepts

### 1. Agents

Agents are autonomous units that perform specific tasks:

```javascript
class MyAgent extends BaseAgent {
  async execute(input, metadata) {
    // Agent logic here
    return result;
  }
}
```

**Base Agent Features:**
- Automatic logging
- Metrics collection
- Error handling
- State management

### 2. Tasks

Each agent execution creates a tracked task:

```javascript
{
  taskId: "uuid",
  agentName: "anonymization",
  status: "pending" | "running" | "completed" | "failed",
  result: {...},
  startTime: timestamp,
  endTime: timestamp,
  duration: milliseconds
}
```

### 3. Workflows

Workflows compose multiple agents:

```javascript
nasiko.defineWorkflow('document-upload', {
  name: 'Document Upload',
  steps: [
    {
      name: 'anonymize',
      type: 'agent',
      agentName: 'anonymization',
      inputMapping: (context) => context.input
    },
    {
      name: 'chunk',
      type: 'agent',
      agentName: 'retrieval',
      inputMapping: (context) => ({
        documentId: context.results.anonymize.documentId,
        text: context.results.anonymize.text
      })
    }
  ]
});
```

## Execution Modes

### Sequential Execution

```javascript
// Step 1 completes before Step 2 starts
steps: [
  { type: 'agent', agentName: 'agent1' },
  { type: 'agent', agentName: 'agent2' }
]
```

### Parallel Execution

```javascript
// Both agents run simultaneously
steps: [
  {
    type: 'parallel',
    agents: [
      { agentName: 'agent1' },
      { agentName: 'agent2' }
    ]
  }
]
```

### Conditional Execution

```javascript
steps: [
  {
    type: 'conditional',
    condition: (context) => context.input.includeDiet,
    thenSteps: [
      { type: 'agent', agentName: 'diet' }
    ],
    elseSteps: [
      { type: 'agent', agentName: 'default' }
    ]
  }
]
```

## Context Management

Workflow context accumulates results:

```javascript
{
  workflowId: "uuid",
  workflowName: "document-upload",
  input: { ... },          // Original input
  results: {               // Accumulated results
    anonymize: { ... },
    chunk: { ... }
  },
  metadata: { ... },       // Additional metadata
  startTime: timestamp
}
```

## Agent Registration

```javascript
import { nasiko } from './orchestrator/nasiko.js';
import { MyAgent } from './agents/my-agent.js';

// Create agent instance
const myAgent = new MyAgent({ config: 'value' });

// Register with orchestrator
nasiko.registerAgent('my-agent', myAgent);

// Execute
const result = await nasiko.executeAgent('my-agent', {
  input: 'data'
});
```

## Error Handling

### Automatic Retry (Future Enhancement)

```javascript
{
  type: 'agent',
  agentName: 'anonymization',
  retry: {
    maxAttempts: 3,
    backoff: 'exponential'
  }
}
```

### Fallback Agents (Future Enhancement)

```javascript
{
  type: 'agent',
  agentName: 'primary-agent',
  fallback: 'backup-agent'
}
```

## Observability

### Agent Metrics

```javascript
GET /api/orchestrator/status

{
  "registeredAgents": ["anonymization", "retrieval", "diet"],
  "activeTaskCount": 3,
  "totalTasksExecuted": 156,
  "agentStatus": {
    "anonymization": {
      "status": "registered",
      "recentTaskCount": 45,
      "successRate": "97.78%",
      "averageDuration": 2341
    }
  }
}
```

### Task History

Nasiko maintains the last 100 tasks in memory for debugging:

```javascript
nasiko.taskHistory
// Array of AgentTask objects with full execution details
```

### Cloud Logging Integration

All agent executions are automatically logged to Google Cloud Logging:

```javascript
[AnonymizationAgent] Starting execution
[AnonymizationAgent] Text extraction complete: 1234 chars
[AnonymizationAgent] PII detection complete: 8 entities found
[AnonymizationAgent] Execution successful: 2341ms
```

## Best Practices

### 1. Keep Agents Focused

Each agent should have a single, well-defined responsibility:
- ✅ AnonymizationAgent: Only handles PII detection and redaction
- ❌ SuperAgent: Handles everything

### 2. Use Workflows for Composition

Don't call agents directly from other agents. Use workflows:
- ✅ Workflow orchestrates Agent A → Agent B
- ❌ Agent A calls Agent B internally

### 3. Validate Inputs

Use the `validateInput()` helper in BaseAgent:

```javascript
async execute(input, metadata) {
  this.validateInput(input, requiredSchema);
  // ...
}
```

### 4. Handle Failures Gracefully

Always return structured errors:

```javascript
async execute(input, metadata) {
  try {
    // Agent logic
  } catch (error) {
    logger.error('[MyAgent] Failed', { error });
    throw new Error(`MyAgent failed: ${error.message}`);
  }
}
```

### 5. Use Input Mapping

Transform workflow context for each agent:

```javascript
{
  type: 'agent',
  agentName: 'retrieval',
  inputMapping: (context) => ({
    // Only pass what retrieval agent needs
    documentId: context.results.anonymize.documentId,
    patientId: context.input.patientId
  })
}
```

## MedSync AI Workflows

### 1. Document Upload Workflow

```
User uploads document
        ↓
[AnonymizationAgent]
  → Extract text (Document AI)
  → Detect PII (Gemini)
  → Redact and store
        ↓
[RetrievalAgent]
  → Chunk text
  → Generate embeddings (Vertex AI)
  → Store in Firestore
        ↓
Response: { documentId, piiCount, chunksCreated }
```

### 2. Medical Consultation Workflow

```
Doctor submits query
        ↓
┌─────────────────────────────┐
│                             │
│  [RetrievalAgent]           │  [DietAgent]
│  → Query expansion          │  → Parse meal plan
│  → Semantic search          │  → Match nutrition
│  → RAG synthesis            │  → Safety checks
│                             │
└─────────────────────────────┘
        ↓
Combine results
        ↓
Response: { medicalSummary, dietPlan }
```

### 3. Patient Onboarding Workflow

```
New patient with 5 documents
        ↓
[Parallel Execution]
  ┌─────────┬─────────┬─────────┬─────────┬─────────┐
  │  Doc 1  │  Doc 2  │  Doc 3  │  Doc 4  │  Doc 5  │
  └─────────┴─────────┴─────────┴─────────┴─────────┘
       ↓         ↓         ↓         ↓         ↓
  [Anonymization Agent for each document]
        ↓
[Sequential Chunking and Embedding]
        ↓
Response: { documents: [...], totalPIIRedacted: 47 }
```

## Future Enhancements

### 1. Agent Versioning
```javascript
nasiko.registerAgent('anonymization', myAgent, { version: '2.0.0' });
```

### 2. Agent Hot-Reloading
```javascript
nasiko.reloadAgent('anonymization');
```

### 3. Distributed Execution
```javascript
nasiko.executeAgent('heavy-agent', input, {
  executionMode: 'distributed',
  workers: 4
});
```

### 4. Workflow Templates
```javascript
nasiko.useTemplate('document-processing', {
  agents: ['anonymization', 'retrieval'],
  parallelism: 3
});
```

### 5. Checkpoint & Resume
```javascript
// Save workflow state
const checkpoint = workflow.saveCheckpoint();

// Resume later
nasiko.resumeWorkflow(checkpoint);
```

## Comparison to Other Orchestrators

| Feature | Nasiko | LangGraph | CrewAI | AutoGen |
|---------|--------|-----------|--------|---------|
| **Simplicity** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| **Google Cloud Native** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐ | ⭐⭐ |
| **Medical Focus** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| **Observability** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ |
| **Workflow Composition** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |

**Nasiko is purpose-built for:**
- Medical AI pipelines
- Google Cloud deployments
- Hackathon-speed development
- Production-ready observability

---

*Nasiko (नासिको) - Sanskrit for "orchestrator" or "conductor"*
