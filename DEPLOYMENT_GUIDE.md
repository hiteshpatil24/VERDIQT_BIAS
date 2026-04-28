# Deploy FairLens to GCP - Free Tier Guide

## Option 1: Firebase Hosting (Frontend) + Cloud Run (Backend) - RECOMMENDED

### Step 1: Install Firebase CLI
```bash
npm install -g firebase-tools
firebase login
```

### Step 2: Initialize Firebase Project
```bash
cd c:\Users\Hitesh Borse\verdiqt2.1
firebase init

# Select:
# - Hosting (for frontend)
# - Functions (optional, for backend)
# - Firestore (already configured)
```

### Step 3: Update server.ts for Production
```typescript
// Add this to server.ts before startServer()
const isProduction = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;

// Serve static files in production
if (isProduction) {
  app.use(express.static('dist'));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}
```

### Step 4: Build Frontend
```bash
npm run build
```

### Step 5: Create firebase.json
```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "/api/**",
        "function": "api"
      },
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  },
  "functions": [
    {
      "source": "functions",
      "codebase": "default"
    }
  ],
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  }
}
```

### Step 6: Deploy Backend to Cloud Functions
```bash
# Create functions directory
mkdir functions
cd functions
npm init -y
npm install express cors @google-cloud/bigquery

# Copy server.ts to functions/index.js (modified for functions)
```

**functions/index.js:**
```javascript
const functions = require('firebase-functions');
const express = require('express');
const cors = require('cors');
const { BigQuery } = require('@google-cloud/bigquery');

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// Initialize BigQuery (uses default credentials in GCP)
const bigquery = new BigQuery();

// Copy all your API endpoints from server.ts
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', bqActive: true, geminiActive: true });
});

// ... copy other endpoints from server.ts ...

// Export as Firebase Function
exports.api = functions.https.onRequest(app);
```

### Step 7: Deploy
```bash
# Deploy functions (backend)
firebase deploy --only functions

# Deploy hosting (frontend)
firebase deploy --only hosting

# Deploy everything
firebase deploy
```

### Free Tier Limits:
- **Firebase Hosting**: 10GB/month bandwidth, 1GB storage
- **Cloud Functions**: 2M invocations/month, 400K GB-seconds
- **Cloud Firestore**: 1GB stored, 50K reads/day, 20K writes/day

---

## Option 2: Cloud Run (Full App Container) - ALTERNATIVE

### Step 1: Create Dockerfile
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install

# Copy all files
COPY . .

# Build frontend
RUN npm run build

# Expose port
EXPOSE 8080

# Start server
CMD ["npm", "run", "start:prod"]
```

### Step 2: Update package.json
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "start": "tsx server.ts",
    "start:prod": "NODE_ENV=production tsx server.ts"
  }
}
```

### Step 3: Update server.ts for Cloud Run
```typescript
const PORT = process.env.PORT || 8080;
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  // Serve built frontend
  app.use(express.static('dist'));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### Step 4: Build and Deploy
```bash
# Install Google Cloud SDK (if not installed)
# https://cloud.google.com/sdk/docs/install

# Authenticate
gcloud auth login

# Set project
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com

# Build container
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/fairlens

# Deploy to Cloud Run
gcloud run deploy fairlens \
  --image gcr.io/YOUR_PROJECT_ID/fairlens \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=AIzaSyC_PWtvRtpbaKr0iPnDek0xvvrlVCOTbHA,GOOGLE_APPLICATION_CREDENTIALS_JSON=${GOOGLE_APPLICATION_CREDENTIALS_JSON}
```

### Free Tier:
- **Cloud Run**: 2 million requests/month, 360K GB-seconds
- **Container Registry**: 500MB storage free

---

## Option 3: App Engine Standard (Simplest)

### Step 1: Create app.yaml
```yaml
runtime: nodejs18

instance_class: F1  # Free tier

automatic_scaling:
  min_instances: 0
  max_instances: 1

env_variables:
  NODE_ENV: production
  GEMINI_API_KEY: AIzaSyC_PWtvRtpbaKr0iPnDek0xvvrlVCOTbHA

handlers:
  - url: /api/.*
    script: auto
  
  - url: /(.*\.js|.*\.css|.*\.png|.*\.jpg|.*\.svg)
    static_files: dist/\1
    upload: dist/.*
  
  - url: /.*
    static_files: dist/index.html
    upload: dist/index.html
```

### Step 2: Deploy
```bash
# Build frontend
npm run build

# Deploy
gcloud app deploy

# Open in browser
gcloud app browse
```

### Free Tier:
- **28 instance hours/day** (F1 instances)
- **1GB egress/day**

---

## Recommended: Firebase + Cloud Run Hybrid

This gives you:
- **Firebase Hosting** (CDN, free SSL, custom domain)
- **Cloud Run** (backend API, scales to zero)
- **Firestore** (database, already configured)

### Architecture:
```
User → Firebase Hosting (fairlens.web.app)
       → Static files (React app)
       → API calls → Cloud Run (fairlens-api-xxxxx-uc.a.run.app)
                     → BigQuery
                     → Gemini API
                     → Firestore
```

### Setup:

**1. Deploy Backend to Cloud Run:**
```bash
# Build and deploy just the API
gcloud run deploy fairlens-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

**2. Update Frontend API URL:**
```typescript
// src/App.tsx or config file
const API_URL = process.env.NODE_ENV === 'production' 
  ? 'https://fairlens-api-xxxxx-uc.a.run.app' 
  : 'http://localhost:3000';
```

**3. Deploy Frontend to Firebase:**
```bash
firebase deploy --only hosting
```

**4. Set CORS on Cloud Run:**
```typescript
// server.ts
app.use(cors({
  origin: ['https://fairlens.web.app', 'https://fairlens.firebaseapp.com'],
  credentials: true
}));
```

---

## Environment Variables on GCP

### Firebase Functions:
```bash
firebase functions:config:set gemini.key="AIzaSyC_PWtvRtpbaKr0iPnDek0xvvrlVCOTbHA"
firebase functions:config:set gcp.project_id="420611190161"
```

### Cloud Run:
```bash
gcloud run services update fairlens \
  --set-env-vars GEMINI_API_KEY=AIzaSyC_PWtvRtpbaKr0iPnDek0xvvrlVCOTbHA
```

### App Engine:
Already set in app.yaml

---

## Custom Domain (Optional)

### Firebase:
```bash
firebase hosting:channel:deploy production
# Then add custom domain in Firebase Console
```

### Cloud Run:
```bash
gcloud run domains create --service fairlens --domain fairlens.yourdomain.com
```

---

## Monitoring & Logs

### View Logs:
```bash
# Firebase Functions
firebase functions:log

# Cloud Run
gcloud logging read "resource.type=cloud_run_revision"

# App Engine
gcloud app logs tail
```

### Free Tier Monitoring:
```bash
# Check usage
gcloud billing accounts list
gcloud projects get-iam-policy YOUR_PROJECT_ID
```

---

## Quick Start Summary

**Easiest (App Engine):**
```bash
npm run build
gcloud app deploy
gcloud app browse
```

**Best Performance (Firebase + Cloud Run):**
```bash
# Backend
gcloud run deploy fairlens-api --source . --region us-central1

# Frontend
firebase deploy --only hosting
```

**Cost: $0/month** (within free tier limits)

---

## Troubleshooting

### 1. CORS Errors
Add to server.ts:
```typescript
app.use(cors({
  origin: ['https://your-project.web.app', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### 2. Environment Variables Not Loading
Use Secret Manager for production:
```bash
gcloud secrets create gemini-api-key --data-file=-
# Paste API key, press Ctrl+D
```

### 3. BigQuery Not Working
Ensure service account has BigQuery permissions:
```bash
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member serviceAccount:PROJECT_ID@appspot.gserviceaccount.com \
  --role roles/bigquery.user
```

---

## Your Live URL Will Be:

| Platform | URL |
|----------|-----|
| Firebase | `https://fairlens-XXXX.web.app` |
| Cloud Run | `https://fairlens-api-XXXX-uc.a.run.app` |
| App Engine | `https://PROJECT_ID.uc.r.appspot.com` |

**Total Cost: $0/month** 🎉
