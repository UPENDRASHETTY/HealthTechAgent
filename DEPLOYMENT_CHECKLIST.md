# ✅ MedSync AI Backend - Deployment Checklist

Complete checklist for deploying the backend to production.

## 📋 Pre-Deployment Checklist

### 1. Local Development Setup

- [ ] Node.js 18+ installed
- [ ] `npm install` completed successfully
- [ ] `.env` file created from `.env.example`
- [ ] All environment variables configured
- [ ] `npm run dev` starts without errors
- [ ] Health check responds: `curl http://localhost:8080/health`

### 2. Google Cloud Platform Setup

- [ ] GCP project created
- [ ] Billing enabled on project
- [ ] `gcloud` CLI installed and authenticated
- [ ] Project ID set: `gcloud config set project PROJECT_ID`
- [ ] All required APIs enabled:
  - [ ] Cloud Run API
  - [ ] Vertex AI API
  - [ ] Document AI API
  - [ ] Cloud Storage API
  - [ ] Firestore API
  - [ ] Cloud Build API
  - [ ] Cloud Logging API
- [ ] Firestore database created (Native mode, asia-south1)
- [ ] Cloud Storage buckets created:
  - [ ] `PROJECT_ID-medsync-original-docs`
  - [ ] `PROJECT_ID-medsync-anonymized-docs`

### 3. Document AI Setup

- [ ] Document AI processor created
- [ ] Processor type: "Document OCR"
- [ ] Processor region: asia-south1
- [ ] Processor ID noted and added to `.env`
- [ ] Test processor with sample document

### 4. Firebase Setup

- [ ] Firebase project created/linked
- [ ] Firebase Authentication enabled
- [ ] Auth providers configured (Email/Password, Google)
- [ ] Firebase Admin SDK configured in `src/middleware/auth.js`

### 5. Service Account Setup

- [ ] Service account created: `medsync-ai-backend@PROJECT_ID.iam.gserviceaccount.com`
- [ ] Permissions granted:
  - [ ] `roles/aiplatform.user`
  - [ ] `roles/documentai.apiUser`
  - [ ] `roles/storage.admin`
  - [ ] `roles/datastore.user`
  - [ ] `roles/logging.logWriter`
- [ ] Service account key downloaded
- [ ] Key saved as `service-account-key.json`
- [ ] Key file added to `.gitignore`

### 6. Security Configuration

- [ ] `JWT_SECRET` generated and set in `.env`
- [ ] `ENCRYPTION_KEY` generated (32 characters) and set in `.env`
- [ ] `.gitignore` includes sensitive files:
  - [ ] `.env`
  - [ ] `service-account-key.json`
  - [ ] `*-key.json`
  - [ ] `node_modules/`
- [ ] No secrets committed to git
- [ ] CORS origins configured for production

### 7. Code Quality

- [ ] Code linted: `npm run lint` (if configured)
- [ ] No console.logs in production code
- [ ] Error handling implemented
- [ ] Input validation on all endpoints
- [ ] Rate limiting configured

## 🚀 Deployment Steps

### Step 1: Pre-Deployment Verification

```bash
# Test locally one more time
npm run dev

# In another terminal
curl http://localhost:8080/health
curl http://localhost:8080/api/orchestrator/status -H "Authorization: Bearer TEST_TOKEN"
```

- [ ] All endpoints respond correctly
- [ ] No errors in console
- [ ] Agents initialize successfully

### Step 2: Build Docker Image Locally (Optional)

```bash
docker build -t medsync-ai-backend .
docker run -p 8080:8080 --env-file .env medsync-ai-backend
```

- [ ] Docker image builds successfully
- [ ] Container runs without errors
- [ ] Health check passes in container

### Step 3: Deploy to Cloud Run

#### Option A: Using deploy.sh script

```bash
chmod +x deploy.sh
./deploy.sh
```

#### Option B: Manual deployment

```bash
# Submit build to Cloud Build
gcloud builds submit --tag gcr.io/PROJECT_ID/medsync-ai-backend

# Deploy to Cloud Run
gcloud run deploy medsync-ai-backend \
  --image gcr.io/PROJECT_ID/medsync-ai-backend \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --max-instances 10 \
  --set-env-vars "GCP_PROJECT_ID=PROJECT_ID,NODE_ENV=production"
```

- [ ] Build completes successfully
- [ ] Deployment completes without errors
- [ ] Service URL obtained

### Step 4: Post-Deployment Verification

```bash
# Get service URL
SERVICE_URL=$(gcloud run services describe medsync-ai-backend \
  --region asia-south1 --format 'value(status.url)')

echo "Service URL: $SERVICE_URL"
```

Test endpoints:

```bash
# Health check
curl $SERVICE_URL/health

# Expected: {"status":"healthy",...}
```

- [ ] Health check passes
- [ ] Returns 200 status code
- [ ] Service is accessible

```bash
# Orchestrator status (requires auth)
curl $SERVICE_URL/api/orchestrator/status \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

- [ ] Returns orchestrator status
- [ ] Shows 3 registered agents
- [ ] Shows 3 defined workflows

### Step 5: Initialize Data

```bash
# The nutrition KB should initialize automatically on first run
# Verify in Firestore console

# Go to: https://console.cloud.google.com/firestore/data
# Check collection: nutrition_kb
```

- [ ] Firestore collections created:
  - [ ] `nutrition_kb`
  - [ ] `patients`
  - [ ] `documents`
  - [ ] `document_chunks`
  - [ ] `pii_mappings`
  - [ ] `agent_logs`

### Step 6: Test All Agents

#### Test Retrieval Agent

```bash
curl -X POST $SERVICE_URL/api/retrieve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-patient",
    "query": "What is the patient history?",
    "conversationHistory": []
  }'
```

- [ ] Returns response with `summary` field
- [ ] Returns empty or relevant results
- [ ] No errors

#### Test Diet Agent

```bash
curl -X POST $SERVICE_URL/api/diet/substitute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-patient",
    "originalPlan": "Quinoa salad",
    "constraints": {"unavailable": ["quinoa"], "budget": "low"}
  }'
```

- [ ] Returns substitutions array
- [ ] Includes Indian ingredient alternatives
- [ ] Cost comparisons included

#### Test Upload Workflow (with actual file)

```bash
curl -X POST $SERVICE_URL/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "document=@sample-report.pdf" \
  -F "patientId=test-patient" \
  -F "documentType=lab_report"
```

- [ ] File uploads successfully
- [ ] Anonymization completes
- [ ] Chunking completes
- [ ] Document stored in Firestore

## 📊 Monitoring Setup

### Cloud Logging

```bash
# View logs
gcloud logs read --service=medsync-ai-backend --limit=50

# View errors only
gcloud logs read --service=medsync-ai-backend \
  --filter="severity>=ERROR" --limit=20
```

- [ ] Logs are being written
- [ ] No critical errors
- [ ] Agent logs visible

### Cloud Monitoring

- [ ] Go to: https://console.cloud.google.com/monitoring
- [ ] Check Cloud Run metrics:
  - [ ] Request count
  - [ ] Request latency
  - [ ] Error rate
  - [ ] Instance count

### Set Up Alerts (Optional)

- [ ] Alert for error rate > 5%
- [ ] Alert for latency > 5s
- [ ] Alert for instance count = 0 (service down)

## 🔒 Security Hardening

### Production Environment

- [ ] `NODE_ENV=production` in Cloud Run environment variables
- [ ] Rate limiting enabled
- [ ] CORS restricted to specific origins
- [ ] Helmet.js security headers enabled
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention (using Firestore, not SQL)
- [ ] XSS prevention (Express defaults)

### Secrets Management

- [ ] Service account key NOT in code repository
- [ ] `.env` file NOT in code repository
- [ ] Use Google Secret Manager for production secrets (future)
- [ ] Environment variables set in Cloud Run, not in code

### Access Control

- [ ] Firebase Authentication required for all `/api/*` endpoints
- [ ] Service account follows principle of least privilege
- [ ] Cloud Storage buckets not public
- [ ] Firestore security rules configured (if using client SDK)

## 📈 Performance Optimization

### Cloud Run Configuration

- [ ] Memory: 2Gi (adjust based on load)
- [ ] CPU: 2 (adjust based on load)
- [ ] Max instances: 10 (adjust based on expected traffic)
- [ ] Min instances: 0 (cold starts acceptable) or 1 (no cold starts)
- [ ] Timeout: 300s (5 minutes)

### Cost Optimization

- [ ] Min instances = 0 for hackathon/demo (no always-on costs)
- [ ] Request-based scaling enabled
- [ ] Firestore indexes created for common queries
- [ ] Cloud Storage lifecycle policies configured

## 🧪 Load Testing (Optional)

```bash
# Install Apache Bench
apt-get install apache2-utils

# Test health endpoint
ab -n 1000 -c 10 $SERVICE_URL/health

# Test retrieval endpoint (with auth)
ab -n 100 -c 5 -H "Authorization: Bearer TOKEN" \
  -p data.json -T application/json $SERVICE_URL/api/retrieve
```

- [ ] Health endpoint handles 1000 requests
- [ ] API endpoints handle expected load
- [ ] Latency < 5s for p95
- [ ] No errors under load

## 📱 Frontend Integration

### Provide to Frontend Team

- [ ] Service URL: `https://medsync-ai-backend-xxx.run.app`
- [ ] API documentation: `docs/API_EXAMPLES.md`
- [ ] Sample auth token for testing
- [ ] Postman collection (optional)

### CORS Configuration

- [ ] Add frontend domain to CORS allowed origins
- [ ] Update `.env`: `ALLOWED_ORIGINS=https://frontend-domain.com,https://localhost:3000`
- [ ] Redeploy backend

## 🎬 Demo Preparation

### Sample Data

- [ ] Create test patient: `demo-patient-1`
- [ ] Upload 3-4 sample medical documents
- [ ] Prepare demo queries:
  1. "What is the patient's diabetes history?"
  2. "Any history of allergic reactions?"
  3. "Show latest lab results"
- [ ] Prepare demo diet plan:
  - Original: "Quinoa bowl with avocado and chia seeds"
  - Constraints: unavailable, low budget

### Demo Script

- [ ] Practice health check demo
- [ ] Practice document upload + anonymization
- [ ] Practice doctor query with citations
- [ ] Practice diet substitution
- [ ] Practice orchestrator status dashboard
- [ ] Time demo: should be < 5 minutes

### Backup Plan

- [ ] Record screen recording of working demo
- [ ] Prepare slide deck with screenshots
- [ ] Have Postman collection ready as backup
- [ ] Print important logs/metrics

## ✅ Final Checks

- [ ] All endpoints respond correctly
- [ ] No errors in Cloud Logging
- [ ] Firebase Auth working
- [ ] All 3 agents functional
- [ ] Orchestrator shows healthy status
- [ ] Documentation complete
- [ ] Code pushed to GitHub
- [ ] Team has access to deployment
- [ ] Demo data prepared
- [ ] Demo script practiced

## 🎉 Deployment Complete!

Service URL: __________________________________

Firebase Project: __________________________________

GCP Project ID: __________________________________

Deployed By: __________________________________

Deployed On: __________________________________

## 🆘 Troubleshooting

### Service won't start

1. Check Cloud Run logs: `gcloud logs read --service=medsync-ai-backend --limit=10`
2. Verify environment variables are set
3. Check service account permissions
4. Verify Firestore database exists

### Agent execution fails

1. Check Cloud Logging for agent-specific errors
2. Verify Gemini API quota
3. Check Document AI processor ID
4. Verify Firestore collections exist

### Authentication fails

1. Verify Firebase project ID matches GCP project
2. Check Firebase Auth is enabled
3. Regenerate auth token
4. Check `Authorization` header format: `Bearer <token>`

### High latency

1. Check Cloud Run instance count (may be cold starting)
2. Increase min instances to 1 (no cold starts)
3. Optimize agent prompts (reduce token count)
4. Enable Firestore indexes

---

**Status**: [ ] Ready for Production | [ ] Ready for Demo | [ ] Needs Review

**Reviewer**: __________________________________

**Notes**: 
