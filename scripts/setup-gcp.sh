#!/bin/bash

# MedSync AI - Google Cloud Platform Setup Script
# This script sets up all required GCP services and configurations

set -e

echo "🏥 MedSync AI - GCP Setup"
echo "=========================="
echo ""

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo "❌ Error: gcloud CLI not found. Please install it first:"
    echo "   https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Get or set project ID
if [ -z "$GCP_PROJECT_ID" ]; then
    echo "📋 Enter your GCP Project ID:"
    read GCP_PROJECT_ID
fi

echo "Using Project ID: $GCP_PROJECT_ID"
gcloud config set project $GCP_PROJECT_ID

# Set region
REGION="asia-south1"
echo "Region: $REGION"
echo ""

# Enable required APIs
echo "🔌 Enabling required Google Cloud APIs..."
gcloud services enable \
  run.googleapis.com \
  aiplatform.googleapis.com \
  documentai.googleapis.com \
  storage.googleapis.com \
  firestore.googleapis.com \
  cloudbuild.googleapis.com \
  logging.googleapis.com \
  secretmanager.googleapis.com

echo "✅ APIs enabled"
echo ""

# Create Firestore database
echo "🗄️ Creating Firestore database..."
gcloud firestore databases create \
  --location=$REGION \
  --type=firestore-native \
  2>/dev/null || echo "Firestore database already exists"

echo "✅ Firestore ready"
echo ""

# Create Cloud Storage buckets
echo "☁️ Creating Cloud Storage buckets..."

ORIGINAL_BUCKET="${GCP_PROJECT_ID}-medsync-original-docs"
ANONYMIZED_BUCKET="${GCP_PROJECT_ID}-medsync-anonymized-docs"

gsutil mb -l $REGION gs://$ORIGINAL_BUCKET 2>/dev/null || echo "Original docs bucket already exists"
gsutil mb -l $REGION gs://$ANONYMIZED_BUCKET 2>/dev/null || echo "Anonymized docs bucket already exists"

# Enable encryption
gsutil encryption default gs://$ORIGINAL_BUCKET
gsutil encryption default gs://$ANONYMIZED_BUCKET

echo "✅ Storage buckets ready"
echo ""

# Create Document AI Processor
echo "📄 Setting up Document AI processor..."
echo "⚠️  Note: Document AI processor creation requires manual setup"
echo "   Please create a processor manually at:"
echo "   https://console.cloud.google.com/ai/document-ai"
echo "   Processor Type: OCR Processor"
echo ""
echo "   After creation, note down the Processor ID"
echo ""

# Create service account
echo "👤 Creating service account..."
SA_NAME="medsync-ai-backend"
SA_EMAIL="${SA_NAME}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"

gcloud iam service-accounts create $SA_NAME \
  --display-name="MedSync AI Backend Service Account" \
  2>/dev/null || echo "Service account already exists"

# Grant necessary permissions
echo "🔐 Granting permissions..."
gcloud projects add-iam-policy-binding $GCP_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/aiplatform.user"

gcloud projects add-iam-policy-binding $GCP_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/documentai.apiUser"

gcloud projects add-iam-policy-binding $GCP_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/storage.admin"

gcloud projects add-iam-policy-binding $GCP_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/datastore.user"

gcloud projects add-iam-policy-binding $GCP_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/logging.logWriter"

echo "✅ Permissions granted"
echo ""

# Create service account key
echo "🔑 Creating service account key..."
KEY_FILE="service-account-key.json"

if [ -f "$KEY_FILE" ]; then
    echo "⚠️  $KEY_FILE already exists. Skipping key creation."
else
    gcloud iam service-accounts keys create $KEY_FILE \
      --iam-account=$SA_EMAIL
    echo "✅ Service account key created: $KEY_FILE"
    echo "⚠️  IMPORTANT: Keep this file secure and never commit to git!"
fi
echo ""

# Create .env file
echo "📝 Creating .env file..."
cat > .env << EOF
# Google Cloud Configuration
GCP_PROJECT_ID=$GCP_PROJECT_ID
GCP_LOCATION=$REGION
GOOGLE_APPLICATION_CREDENTIALS=./service-account-key.json

# Vertex AI Configuration
GEMINI_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004

# Document AI Configuration
DOCUMENT_AI_PROCESSOR_ID=YOUR_PROCESSOR_ID_HERE

# Firebase Configuration
FIREBASE_PROJECT_ID=$GCP_PROJECT_ID
FIREBASE_STORAGE_BUCKET=${GCP_PROJECT_ID}.appspot.com

# Server Configuration
PORT=8080
NODE_ENV=development

# Security (CHANGE THESE IN PRODUCTION!)
JWT_SECRET=$(openssl rand -base64 32)
ENCRYPTION_KEY=$(openssl rand -base64 32)

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Cloud Storage
ORIGINAL_DOCS_BUCKET=$ORIGINAL_BUCKET
ANONYMIZED_DOCS_BUCKET=$ANONYMIZED_BUCKET

# Firestore Collections
PATIENTS_COLLECTION=patients
DOCUMENTS_COLLECTION=documents
PII_MAPPINGS_COLLECTION=pii_mappings
NUTRITION_KB_COLLECTION=nutrition_kb
AGENT_LOGS_COLLECTION=agent_logs
EOF

echo "✅ .env file created"
echo ""

echo "=========================================="
echo "✅ GCP Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Create a Document AI processor:"
echo "   https://console.cloud.google.com/ai/document-ai?project=$GCP_PROJECT_ID"
echo "   Then update DOCUMENT_AI_PROCESSOR_ID in .env"
echo ""
echo "2. Set up Firebase Authentication:"
echo "   https://console.firebase.google.com/project/$GCP_PROJECT_ID/authentication"
echo ""
echo "3. Install dependencies:"
echo "   npm install"
echo ""
echo "4. Run the development server:"
echo "   npm run dev"
echo ""
echo "5. Deploy to Cloud Run:"
echo "   ./deploy.sh"
echo ""
echo "Resources created:"
echo "  • Project: $GCP_PROJECT_ID"
echo "  • Region: $REGION"
echo "  • Service Account: $SA_EMAIL"
echo "  • Original Docs Bucket: gs://$ORIGINAL_BUCKET"
echo "  • Anonymized Docs Bucket: gs://$ANONYMIZED_BUCKET"
echo "  • Firestore Database: (default)"
echo ""
