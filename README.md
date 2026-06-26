# 🏥 MedSync AI Backend

> **Agent Arena Bangalore 2026 | Track B: Enterprise Agent Engineering**

A 3-agent medical continuity platform backend built with:
- **Nasiko Orchestration Framework** for multi-agent coordination
- **Google Cloud Services** (Gemini, Vertex AI, Document AI, Firestore, Cloud Run)
- **Node.js + Express** REST API

## 🤖 Architecture

### Three Specialized Agents

1. **🔒 Anonymization Agent**
   - Extracts text using Google Document AI
   - Detects PII using Gemini 2.5 Pro with structured output
   - Redacts sensitive information with reversible mapping
   - Stores encrypted originals in Cloud Storage

2. **🔍 Smart Retrieval Agent (RAG)**
   - Generates embeddings using Vertex AI text-embedding-004
   - Semantic search across anonymized documents
   - RAG synthesis with citations using Gemini 2.5 Pro
   - Provides source-backed medical summaries

3. **🥗 Diet Substitution Agent**
   - Matches nutritional profiles of Indian ingredients
   - Safety checks against medical conditions
   - Cost and availability optimization
   - Culturally appropriate substitutions

### Nasiko Orchestrator

The **Nasiko Framework** manages:
- Agent lifecycle and registration
- Sequential and parallel execution
- Workflow composition
- State management
- Error handling and recovery
- Metrics and observability

## 📦 Google Services Used

| # | Service | Usage |
|---|---------|-------|
| 1 | **Gemini 2.5 Pro** | PII detection, RAG synthesis, nutrition matching |
| 2 | **Vertex AI** | Text embeddings (text-embedding-004) |
| 3 | **Document AI** | OCR and text extraction from PDFs/scans |
| 4 | **Cloud Storage** | Encrypted original document storage |
| 5 | **Firestore** | Patient records, anonymized docs, embeddings, nutrition KB |
| 6 | **Firebase Auth** | User authentication |
| 7 | **Cloud Logging** | Audit trail and observability |
| 8 | **Cloud Run** | Serverless deployment |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Google Cloud Project with billing enabled
- Service account key with permissions:
  - Document AI User
  - Vertex AI User
  - Firestore User
  - Storage Admin
  - Cloud Run Admin

### Local Development

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your GCP credentials

# Run development server
npm run dev

# The server starts on http://localhost:8080
```

### Environment Variables

```env
# Google Cloud
GCP_PROJECT_ID=your-project-id
GCP_LOCATION=asia-south1
GOOGLE_APPLICATION_CREDENTIALS=./service-account-key.json

# Vertex AI
GEMINI_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004

# Document AI
DOCUMENT_AI_PROCESSOR_ID=your-processor-id

# Firebase
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_STORAGE_BUCKET=your-bucket-name

# Server
PORT=8080
NODE_ENV=development

# Security
JWT_SECRET=your-secret
ENCRYPTION_KEY=your-32-char-key
```

## 📡 API Endpoints

### Health Check
```bash
GET /health
```

### Anonymization
```bash
POST /api/anonymize
Authorization: Bearer <firebase-token>
Content-Type: multipart/form-data

{
  "document": <file>,
  "patientId": "patient-123",
  "redactionLevel": "strict"
}
```

### Smart Retrieval
```bash
POST /api/retrieve
Authorization: Bearer <firebase-token>
Content-Type: application/json

{
  "patientId": "patient-123",
  "query": "What is the patient's diabetes history?",
  "conversationHistory": []
}
```

### Diet Substitution
```bash
POST /api/diet/substitute
Authorization: Bearer <firebase-token>
Content-Type: application/json

{
  "patientId": "patient-123",
  "originalPlan": "Quinoa salad with avocado and chia seeds",
  "constraints": {
    "unavailable": ["quinoa", "avocado"],
    "budget": "low",
    "preferences": ["vegetarian"]
  }
}
```

### Document Upload (Full Workflow)
```bash
POST /api/upload
Authorization: Bearer <firebase-token>
Content-Type: multipart/form-data

{
  "document": <file>,
  "patientId": "patient-123",
  "documentType": "lab_report"
}
```

### Orchestrator Status
```bash
GET /api/orchestrator/status
Authorization: Bearer <firebase-token>

# Returns Nasiko orchestrator status, agent metrics, active tasks
```

## 🐳 Docker Deployment

### Build and Run Locally
```bash
# Build image
docker build -t medsync-ai-backend .

# Run container
docker run -p 8080:8080 \
  -e GCP_PROJECT_ID=your-project \
  -e GOOGLE_APPLICATION_CREDENTIALS=/app/key.json \
  -v $(pwd)/service-account-key.json:/app/key.json \
  medsync-ai-backend
```

### Deploy to Cloud Run
```bash
# Make deployment script executable
chmod +x deploy.sh

# Deploy
./deploy.sh

# Or use gcloud directly
gcloud builds submit --tag gcr.io/PROJECT_ID/medsync-ai-backend
gcloud run deploy medsync-ai-backend \
  --image gcr.io/PROJECT_ID/medsync-ai-backend \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated
```

## 🏗️ Project Structure

```
medsync-ai-backend/
├── src/
│   ├── agents/              # Three specialized agents
│   │   ├── base-agent.js
│   │   ├── anonymization-agent.js
│   │   ├── retrieval-agent.js
│   │   └── diet-substitution-agent.js
│   ├── orchestrator/        # Nasiko orchestration framework
│   │   └── nasiko.js
│   ├── routes/              # API routes
│   │   ├── anonymize.js
│   │   ├── retrieve.js
│   │   ├── diet.js
│   │   ├── upload.js
│   │   ├── orchestrator.js
│   │   └── health.js
│   ├── middleware/          # Express middleware
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── init/                # Initialization and bootstrap
│   │   ├── agents.js
│   │   ├── bootstrap.js
│   │   └── nutrition-kb.js
│   ├── lib/                 # Utilities
│   │   └── logger.js
│   └── server.js            # Express server
├── Dockerfile
├── cloudbuild.yaml
├── deploy.sh
├── package.json
└── README.md
```

## 🔐 Security

- **Firebase Authentication** for all API endpoints
- **Encrypted PII storage** with patient-specific keys
- **Rate limiting** (100 requests per 15 minutes)
- **Helmet.js** for HTTP header security
- **CORS** with configurable origins
- **Cloud Logging** for audit trails

## 🧪 Testing

```bash
# Run tests
npm test

# With coverage
npm test -- --coverage

# Lint code
npm run lint
```

## 📊 Monitoring

View logs in Google Cloud Console:
```bash
gcloud logs read --service=medsync-ai-backend --limit=50
```

View metrics:
```bash
curl https://YOUR-SERVICE-URL/api/orchestrator/status
```

## 🤝 Agent Workflows

### Example: Document Upload Workflow
```javascript
// Automatically runs: Anonymization → Chunking → Embedding
POST /api/upload

// Behind the scenes (Nasiko):
1. AnonymizationAgent.execute()
   - Extract text (Document AI)
   - Detect PII (Gemini)
   - Redact and store
2. RetrievalAgent.chunkAndStore()
   - Split into chunks
   - Generate embeddings (Vertex AI)
   - Store in Firestore
```

### Example: Medical Consultation Workflow
```javascript
// Combined retrieval + diet recommendation
POST /api/orchestrator/workflow/medical-consultation

{
  "patientId": "patient-123",
  "doctorQuery": "Diabetes management history?",
  "includeDietPlan": true,
  "dietPlan": "Low-carb meal plan",
  "dietConstraints": { "budget": "low" }
}

// Executes in parallel:
- RetrievalAgent: Fetch diabetes history
- DietAgent: Generate budget-friendly low-carb plan
```

## 🎯 Demo Data

To test with synthetic medical data:

```bash
# Upload sample documents
curl -X POST http://localhost:8080/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "document=@sample-lab-report.pdf" \
  -F "patientId=demo-patient-1"

# Query medical history
curl -X POST http://localhost:8080/api/retrieve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "demo-patient-1",
    "query": "Show me the latest HbA1c results"
  }'
```

## 📝 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Built for **Agent Arena Bangalore 2026**
- Uses **Nasiko** orchestration framework
- Powered by **Google Cloud AI** services

---

**Built with ❤️ for improving medical continuity in India**
