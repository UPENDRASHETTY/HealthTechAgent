# 📡 API Examples

Complete examples for all MedSync AI Backend endpoints.

## Authentication

All protected endpoints require Firebase Authentication token:

```bash
# Get token from Firebase (client-side)
const token = await firebase.auth().currentUser.getIdToken();

# Use in requests
curl -H "Authorization: Bearer $TOKEN"
```

## 1. Health Check

```bash
curl http://localhost:8080/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-15T10:30:00.000Z",
  "uptime": 3600,
  "service": "medsync-ai-backend"
}
```

## 2. Anonymize Document

```bash
curl -X POST http://localhost:8080/api/anonymize \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "document=@lab-report.pdf" \
  -F "patientId=patient-123" \
  -F "redactionLevel=strict"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "anonymizedDocId": "doc-uuid-123",
    "originalDocId": "orig-uuid-456",
    "piiCount": 12,
    "highConfidenceCount": 10,
    "flaggedForReview": [
      {
        "text": "Dr. Sharma",
        "type": "DOCTOR_NAME",
        "confidence": 0.85,
        "context": "Referred by Dr. Sharma on 15th Jan"
      }
    ],
    "processingTime": 1645523400000
  },
  "taskId": "task-uuid-789",
  "duration": 2341
}
```

## 3. Upload Document (Full Workflow)

Automatically anonymizes + chunks + embeds for retrieval:

```bash
curl -X POST http://localhost:8080/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "document=@prescription.pdf" \
  -F "patientId=patient-123" \
  -F "documentType=prescription" \
  -F "redactionLevel=moderate"
```

**Response:**
```json
{
  "success": true,
  "message": "Document uploaded and processed successfully",
  "data": {
    "anonymize": {
      "anonymizedDocId": "doc-uuid-123",
      "piiCount": 8
    },
    "chunk-and-embed": {
      "chunksCreated": 12,
      "embeddingsGenerated": 12
    }
  },
  "workflowId": "workflow-uuid-456",
  "duration": 5234
}
```

## 4. Query Medical History (RAG)

```bash
curl -X POST http://localhost:8080/api/retrieve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "patient-123",
    "query": "What is the patient'\''s diabetes management history?",
    "conversationHistory": []
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "The patient has Type 2 Diabetes Mellitus diagnosed in March 2024 [Source 1]. Current medication includes Metformin 500mg twice daily [Source 2]. HbA1c trend shows improvement: 8.1% (Mar 2024) → 7.2% (Sep 2024) → 6.9% (Mar 2025) [Source 3]. Blood glucose levels are currently well-controlled with fasting glucose averaging 105 mg/dL [Source 3].",
    "citations": [
      {
        "sourceNumber": 1,
        "documentId": "doc-uuid-abc",
        "documentName": "discharge-summary-apollo.pdf",
        "pageNumber": 2,
        "excerpt": "Patient diagnosed with Type 2 Diabetes Mellitus on 15th March 2024. Initial presentation with polyuria, polydipsia...",
        "relevanceScore": "0.923"
      },
      {
        "sourceNumber": 2,
        "documentId": "doc-uuid-def",
        "documentName": "prescription-jan-2026.pdf",
        "pageNumber": 1,
        "excerpt": "Rx: Tab. Metformin 500mg - 1-0-1 (twice daily with meals). Duration: 3 months. Follow-up: April 2026...",
        "relevanceScore": "0.891"
      },
      {
        "sourceNumber": 3,
        "documentId": "doc-uuid-ghi",
        "documentName": "lab-results-srl.pdf",
        "pageNumber": 1,
        "excerpt": "HbA1c: 6.9% (Reference: <7.0% for diabetic patients). Fasting Blood Glucose: 102 mg/dL...",
        "relevanceScore": "0.876"
      }
    ],
    "followUpSuggestions": [
      "Are there any complications or comorbidities related to diabetes?",
      "What dietary modifications have been recommended?",
      "Has the patient experienced any hypoglycemic episodes?"
    ],
    "confidence": 0.89,
    "chunksRetrieved": 5
  },
  "taskId": "task-uuid-xyz",
  "duration": 3421
}
```

## 5. Diet Substitution

```bash
curl -X POST http://localhost:8080/api/diet/substitute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "patient-123",
    "originalPlan": "Breakfast: Quinoa bowl with avocado, chia seeds, and kale. Snack: Blueberries with Greek yogurt.",
    "constraints": {
      "unavailable": ["quinoa", "avocado", "kale", "blueberries"],
      "budget": "low",
      "preferences": ["vegetarian"],
      "allergies": []
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "substitutions": [
      {
        "original": "quinoa",
        "substitute": "dalia (broken wheat)",
        "nutritionMatch": 94,
        "costComparison": {
          "original": "₹800/kg",
          "substitute": "₹60/kg",
          "savings": "92% cheaper"
        },
        "warnings": [],
        "availability": "Available at all local kirana stores",
        "reasoning": "Dalia provides similar protein and fiber content with lower glycemic index, making it suitable for diabetes management."
      },
      {
        "original": "avocado",
        "substitute": "mashed banana with flaxseed powder",
        "nutritionMatch": 87,
        "costComparison": {
          "original": "₹250/piece",
          "substitute": "₹5 + ₹40 = ₹45",
          "savings": "82% cheaper"
        },
        "warnings": [
          "Banana: High potassium - limit to 1 per day due to Type 2 Diabetes"
        ],
        "availability": "Banana: everywhere, Flaxseed: grocery stores",
        "reasoning": "Banana provides healthy carbs and potassium, while flaxseed adds omega-3 fatty acids and fiber."
      },
      {
        "original": "chia seeds",
        "substitute": "sabja seeds (basil seeds)",
        "nutritionMatch": 91,
        "costComparison": {
          "original": "₹1500/kg",
          "substitute": "₹200/kg",
          "savings": "87% cheaper"
        },
        "warnings": [],
        "availability": "Available at all Indian grocery stores",
        "reasoning": "Sabja seeds provide similar fiber and omega-3, with better local availability and cost."
      },
      {
        "original": "kale",
        "substitute": "palak (spinach)",
        "nutritionMatch": 96,
        "costComparison": {
          "original": "₹200/kg",
          "substitute": "₹40/kg",
          "savings": "80% cheaper"
        },
        "warnings": [],
        "availability": "Available fresh at vegetable markets",
        "reasoning": "Palak provides similar vitamins, minerals, and fiber with excellent local availability."
      },
      {
        "original": "blueberries",
        "substitute": "jamun (Indian blackberry)",
        "nutritionMatch": 89,
        "costComparison": {
          "original": "₹600/kg",
          "substitute": "₹80/kg (seasonal)",
          "savings": "87% cheaper"
        },
        "warnings": [],
        "availability": "Seasonal (May-July), fresh markets",
        "reasoning": "Jamun is excellent for diabetes with low glycemic index and high antioxidants."
      }
    ],
    "modifiedRecipe": "Breakfast: Dalia (broken wheat) bowl with mashed banana-flaxseed topping, sabja seeds, and fresh palak. Snack: Jamun (if in season) or seasonal berries with curd (dahi).",
    "overallNutrition": {
      "calories": 342,
      "protein": 12.3,
      "carbs": 48.5,
      "fat": 11.2,
      "fiber": 9.8
    },
    "safetyWarnings": [
      "Banana: High potassium content - limit portions due to Type 2 Diabetes"
    ],
    "medicalConsiderations": [
      "Monitor portion sizes and carbohydrate intake",
      "Check blood glucose 2 hours after meals",
      "Low glycemic index substitutions are diabetes-friendly"
    ]
  },
  "taskId": "task-uuid-diet",
  "duration": 4123
}
```

## 6. Orchestrator Status

```bash
curl http://localhost:8080/api/orchestrator/status \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "orchestrator": "Nasiko",
  "version": "1.0.0",
  "status": {
    "registeredAgents": [
      "anonymization",
      "retrieval",
      "diet"
    ],
    "definedWorkflows": [
      "document-upload",
      "patient-onboarding",
      "medical-consultation"
    ],
    "activeTaskCount": 0,
    "totalTasksExecuted": 156,
    "agentStatus": {
      "anonymization": {
        "status": "registered",
        "recentTaskCount": 52,
        "successRate": "98.08%",
        "averageDuration": 2341
      },
      "retrieval": {
        "status": "registered",
        "recentTaskCount": 78,
        "successRate": "96.15%",
        "averageDuration": 3124
      },
      "diet": {
        "status": "registered",
        "recentTaskCount": 26,
        "successRate": "100.00%",
        "averageDuration": 4067
      }
    }
  }
}
```

## 7. Get Registered Agents

```bash
curl http://localhost:8080/api/orchestrator/agents \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "agents": [
    {
      "name": "anonymization",
      "status": {
        "status": "registered",
        "recentTaskCount": 52,
        "successRate": "98.08%",
        "averageDuration": 2341
      }
    },
    {
      "name": "retrieval",
      "status": {
        "status": "registered",
        "recentTaskCount": 78,
        "successRate": "96.15%",
        "averageDuration": 3124
      }
    },
    {
      "name": "diet",
      "status": {
        "status": "registered",
        "recentTaskCount": 26,
        "successRate": "100.00%",
        "averageDuration": 4067
      }
    }
  ]
}
```

## Error Responses

### 400 Bad Request
```json
{
  "error": true,
  "message": "patientId is required"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "No authentication token provided"
}
```

### 500 Internal Server Error
```json
{
  "error": true,
  "message": "Gemini API request failed",
  "stack": "Error: ... (only in development)"
}
```

## Testing with Postman

Import this collection:

```json
{
  "info": {
    "name": "MedSync AI Backend",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:8080"
    },
    {
      "key": "token",
      "value": "YOUR_FIREBASE_TOKEN"
    }
  ],
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/health"
      }
    },
    {
      "name": "Anonymize Document",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{token}}"
          }
        ],
        "body": {
          "mode": "formdata",
          "formdata": [
            {
              "key": "document",
              "type": "file",
              "src": "path/to/document.pdf"
            },
            {
              "key": "patientId",
              "value": "patient-123"
            }
          ]
        },
        "url": "{{baseUrl}}/api/anonymize"
      }
    }
  ]
}
```

---

**Pro Tip:** Use environment variables in Postman to switch between local and production easily!
