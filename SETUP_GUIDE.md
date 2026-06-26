# 🚀 MedSync AI Backend - Complete Setup Guide

This guide will help you set up and deploy the MedSync AI Backend from scratch.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([Download](https://nodejs.org/))
- **Google Cloud Platform account** with billing enabled
- **Git** installed
- **Firebase project** (will be created during setup)

## Step 1: Clone the Repository

```bash
git clone https://github.com/kalamkaar9404/vibecodehack.git
cd vibecodehack
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Google Cloud Platform Setup

### Option A: Automated Setup (Recommended)

```bash
chmod +x scripts/setup-gcp.sh
./scripts/setup-gcp.sh
```

This script will:
- Enable all required GCP APIs
- Create Firestore database
- Create Cloud Storage buckets
- Create service account with permissions
- Generate service account key
- Create `.env` file

### Option B: Manual Setup

1. **Create a GCP Project**
   ```bash
   gcloud projects create YOUR_PROJECT_ID
   gcloud config set project YOUR_PROJECT_ID
   ```

2. **Enable APIs**
   ```bash
   gcloud services enable run.googleapis.com aiplatform.googleapis.com \
     documentai.googleapis.com storage.googleapis.com firestore.googleapis.com \
     cloudbuild.googleapis.com logging.googleapis.com
   ```

3. **Create Firestore Database**
   - Go to [Firestore Console](https://console.cloud.google.com/firestore)
   - Select "Native mode"
   - Choose region: `asia-south1`

4. **Create Storage Buckets**
   ```bash
   gsutil mb -l asia-south1 gs://YOUR_PROJECT_ID-medsync-original-docs
   gsutil mb -l asia-south1 gs://YOUR_PROJECT_ID-medsync-anonymized-docs
   ```

5. **Create Service Account**
   ```bash
   gcloud iam service-accounts create medsync-ai-backend \
     --display-name="MedSync AI Backend"
   ```

6. **Grant Permissions**
   ```bash
   SA_EMAIL="medsync-ai-backend@YOUR_PROJECT_ID.iam.gserviceaccount.com"
   
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:$SA_EMAIL" \
     --role="roles/aiplatform.user"
   
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:$SA_EMAIL" \
     --role="roles/documentai.apiUser"
   
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:$SA_EMAIL" \
     --role="roles/storage.admin"
   
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:$SA_EMAIL" \
     --role="roles/datastore.user"
   ```

7. **Create Service Account Key**
   ```bash
   gcloud iam service-accounts keys create service-account-key.json \
     --iam-account=$SA_EMAIL
   ```

## Step 4: Document AI Processor Setup

1. Go to [Document AI Console](https://console.cloud.google.com/ai/document-ai)
2. Click "Create Processor"
3. Select "Document OCR"
4. Choose region: `asia-south1`
5. Copy the **Processor ID** (format: `abc123def456`)

## Step 5: Firebase Authentication Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Add your GCP project or create new Firebase project
3. Go to Authentication → Get Started
4. Enable "Email/Password" and/or "Google Sign-In"
5. (Optional) Add authorized domains for production

## Step 6: Configure Environment Variables

Edit the `.env` file created by the setup script:

```bash
# Update this with your Document AI Processor ID
DOCUMENT_AI_PROCESSOR_ID=abc123def456

# Verify other values are correct
GCP_PROJECT_ID=your-project-id
GCP_LOCATION=asia-south1
FIREBASE_PROJECT_ID=your-project-id
```

## Step 7: Test Locally

```bash
# Start development server
npm run dev

# In another terminal, test the API
curl http://localhost:8080/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-15T10:30:00.000Z",
  "uptime": 5,
  "service": "medsync-ai-backend"
}
```

## Step 8: Deploy to Cloud Run

### Quick Deploy

```bash
chmod +x deploy.sh
./deploy.sh
```

### Manual Deploy

```bash
# Build and submit
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/medsync-ai-backend

# Deploy to Cloud Run
gcloud run deploy medsync-ai-backend \
  --image gcr.io/YOUR_PROJECT_ID/medsync-ai-backend \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2
```

## Step 9: Verify Deployment

```bash
# Get service URL
SERVICE_URL=$(gcloud run services describe medsync-ai-backend \
  --region asia-south1 --format 'value(status.url)')

# Test health endpoint
curl $SERVICE_URL/health

# Test orchestrator status (requires auth)
curl -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  $SERVICE_URL/api/orchestrator/status
```

## Troubleshooting

### Error: "Document AI processor not found"

- Verify `DOCUMENT_AI_PROCESSOR_ID` in `.env`
- Check processor exists in correct region (`asia-south1`)

### Error: "Permission denied"

- Verify service account has all required roles
- Run: `gcloud projects get-iam-policy YOUR_PROJECT_ID`

### Error: "Firestore not initialized"

- Verify Firestore database exists in `asia-south1`
- Check: https://console.cloud.google.com/firestore/data

### Error: "Firebase token invalid"

- Regenerate token from Firebase Auth
- Verify Firebase project ID matches GCP project ID

## Testing the Agents

### Test Retrieval Agent

```bash
curl -X POST $SERVICE_URL/api/retrieve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-123",
    "query": "What is the patient history?"
  }'
```

### Test Diet Substitution Agent

```bash
curl -X POST $SERVICE_URL/api/diet/substitute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "test-123",
    "originalPlan": "Quinoa salad with avocado",
    "constraints": {
      "unavailable": ["quinoa", "avocado"],
      "budget": "low"
    }
  }'
```

### Test Document Upload

```bash
curl -X POST $SERVICE_URL/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "document=@sample-report.pdf" \
  -F "patientId=test-123" \
  -F "documentType=lab_report"
```

## Production Checklist

Before going to production:

- [ ] Change `JWT_SECRET` and `ENCRYPTION_KEY` in `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Configure CORS allowed origins
- [ ] Set up Cloud Monitoring alerts
- [ ] Configure log retention policies
- [ ] Enable Cloud Armor for DDoS protection
- [ ] Set up automated backups for Firestore
- [ ] Review IAM permissions (principle of least privilege)
- [ ] Enable audit logging
- [ ] Set up CI/CD with Cloud Build triggers

## Monitoring and Logs

### View Logs

```bash
# All logs
gcloud logs read --service=medsync-ai-backend --limit=50

# Error logs only
gcloud logs read --service=medsync-ai-backend \
  --filter="severity>=ERROR" --limit=20

# Specific agent logs
gcloud logs read --service=medsync-ai-backend \
  --filter="jsonPayload.agentName=AnonymizationAgent" --limit=10
```

### View Metrics

```bash
# Service URL
echo $SERVICE_URL/api/orchestrator/status

# Check agent metrics
curl -H "Authorization: Bearer YOUR_TOKEN" \
  $SERVICE_URL/api/orchestrator/agents
```

## Cost Optimization

Estimated costs for moderate usage:

| Service | Monthly Cost |
|---------|--------------|
| Cloud Run (2 vCPU, 2GB RAM, 10K requests) | ~$15 |
| Vertex AI (Gemini 2.0 Flash, 100K requests) | ~$20 |
| Document AI (1000 pages) | ~$15 |
| Firestore (1GB, 100K reads/writes) | ~$10 |
| Cloud Storage (10GB) | ~$0.20 |
| Cloud Logging (10GB) | ~$0.50 |
| **Total** | **~$61/month** |

To reduce costs:
- Use Cloud Run minimum instances = 0
- Enable request batching
- Implement caching layer
- Use cheaper embedding models for testing

## Support

- **Documentation**: See `README.md` and `docs/`
- **API Examples**: See `docs/API_EXAMPLES.md`
- **Nasiko Guide**: See `docs/NASIKO_ORCHESTRATION.md`
- **Issues**: Open an issue on GitHub

## Next Steps

1. Read the [API Examples](docs/API_EXAMPLES.md)
2. Explore [Nasiko Orchestration](docs/NASIKO_ORCHESTRATION.md)
3. Review [Contributing Guidelines](CONTRIBUTING.md)
4. Build a frontend client
5. Add more specialized agents

---

**You're all set! 🎉**

Your MedSync AI Backend is now running with:
- ✅ 3 specialized agents (Anonymization, Retrieval, Diet)
- ✅ Nasiko orchestration framework
- ✅ 8 Google Cloud services integrated
- ✅ Production-ready deployment on Cloud Run
