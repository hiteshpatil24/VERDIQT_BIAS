# System Design Prompt for FairLens (VERDIQT) - Eraser.io

## Complete Prompt for Architecture Diagram

Copy and paste this into Eraser.io AI prompt:

```
Create a comprehensive system architecture diagram for "FairLens" (VERDIQT) - an AI Bias Audit and Governance Platform with the following components:

## FRONTEND LAYER (User Interface)
- React 19 + TypeScript + Vite application
- TailwindCSS for styling with emerald/sky/slate color palette
- Framer Motion for animations
- Recharts for data visualization (Impact Distribution charts)
- Lucide React for icons
- 6-step workflow: Onboarding → Data Upload → Configure → Analyze → Fix → Report
- Onboarding component (5-step guided tour)
- Scenario selection cards (Hiring, Credit, Healthcare)
- CSV upload with PapaParse
- BigQuery connector
- Interactive remediation strategy cards
- Explainable AI Report with export/print functionality

## BACKEND LAYER (API Server)
- Express.js server with TypeScript
- Vite dev server integration
- In-memory caching (24hr TTL) for API optimization
- Environment-based configuration

## AI/ML SERVICES LAYER
### Gemini AI Integration
- Model: Gemini 1.5 Flash
- Endpoints:
  - /api/proxy-detection (identifies proxy variables)
  - /api/vertex-analyze (bias analysis with EEOC framework)
- Intelligent fallback when API unavailable
- Caching to reduce costs

### BigQuery Integration
- EEOC 80% Rule compliance queries
- Disparate impact ratio calculations
- Statistical bias metrics (demographic parity, equalized odds)
- Dataset: COMPAS recidivism data
- Free tier: 1TB queries/month

## DATA STORAGE LAYER
### Firebase
- Firestore: Audit trail storage
- Authentication: Google OAuth via Firebase Auth
- Real-time sync for audit history
- Spark plan (free tier)

### Local Storage
- localStorage: Onboarding completion status
- CSV data parsing with PapaParse

## BIAS DETECTION & REMEDIATION MODULES
### Pre-Audit (Dataset Inspection)
- Schema analysis
- Protected attribute identification (race, gender, age)
- Proxy variable detection (zip code → race, priors_count → bias)
- Feature importance analysis
- Risk assessment scoring

### Active Remediation (3 Strategies)
- Reweighing: Sample weight adjustment (+15-25% improvement)
- Threshold Optimization: Output calibration (+10-15% improvement)
- Adversarial Debiasing: Fairness constraints (+20-30% improvement)
- Simulated implementation (free tier - no actual model training)

### Post-Audit (Monitoring)
- Drift detection (simulated)
- Statistical distribution tracking
- Alert system (high/medium/low)
- Monitoring dashboard

## GOVERNANCE & COMPLIANCE LAYER
- EEOC 80% Rule compliance checking
- Title VII (Civil Rights Act) compliance
- EU AI Act risk assessment framework
- Audit certificate generation
- Explainable AI report with:
  - Executive Summary
  - Fairness Metrics
  - Bias Analysis by Group
  - Proxy Variable Analysis
  - Remediation Results
  - AI-Generated Insights
  - Governance Recommendations

## GOOGLE CLOUD INTEGRATION
- Gemini API: 1,500 requests/day free
- BigQuery: 1TB queries/month free
- Firebase: Spark plan free tier
- Service account authentication
- Project ID: 420611190161

## DATA FLOW ARCHITECTURE
1. User Onboarding (5 steps) → localStorage
2. Dataset Upload (CSV/BigQuery) → PapaParse/BigQuery
3. Pre-Audit Analysis → Gemini API + BigQuery
4. Bias Detection → Statistical calculations + AI analysis
5. Active Remediation → Strategy selection → Simulated results
6. Post-Audit Monitoring → Drift detection
7. Report Generation → Firebase storage + Export

## DEPLOYMENT ARCHITECTURE (Free Tier)
Option 1: App Engine Standard
- Node.js 18 runtime
- F1 instance class (free tier: 28 hrs/day)
- Automatic scaling (0-1 instances)
- Static file serving from /dist

Option 2: Firebase + Cloud Run
- Firebase Hosting: CDN + SSL
- Cloud Run: Containerized backend
- Firestore: Database

## SECURITY LAYER
- CORS configuration for cross-origin requests
- Service account JSON credentials
- Environment variable isolation
- Google OAuth authentication

## EXTERNAL APIS
- Gemini API: generativelanguage.googleapis.com
- BigQuery API: BigQuery client library
- Firebase SDK: Auth + Firestore

## COMPONENT RELATIONSHIPS
Show arrows connecting:
- Frontend → Backend API endpoints
- Backend → Gemini API (with cache)
- Backend → BigQuery
- Backend → Firebase
- User → Onboarding → Main App
- Data → Analysis → Remediation → Monitoring

## COLOR CODING
- Frontend: Blue (#3B82F6)
- Backend: Green (#10B981)
- AI Services: Purple (#8B5CF6)
- Database: Orange (#F97316)
- External APIs: Red (#EF4444)
- Data Flow: Gray arrows

## ANNOTATIONS TO ADD
1. "Free Tier: 1,500 req/day" on Gemini API
2. "Free Tier: 1TB/month" on BigQuery
3. "Simulated (No Cost)" on Remediation
4. "Local Cache" on Caching layer
5. "EEOC 80% Rule" on Compliance module

Create a modern, clean architecture diagram with clear separation of concerns, showing the 6-step user flow and all integration points. Include a legend and data flow arrows.
```

---

## Alternative Shorter Prompt

If you want a more concise version:

```
Create a system architecture diagram for FairLens, an AI Bias Governance Platform:

**Architecture Stack:**
- Frontend: React 19 + TypeScript + Vite + TailwindCSS + Framer Motion
- Backend: Express.js + TypeScript
- AI: Gemini 1.5 Flash API (proxy detection, bias analysis)
- Database: BigQuery (EEOC metrics) + Firebase Firestore (audit trail)
- Auth: Firebase Auth (Google OAuth)

**Key Workflows:**
1. Onboarding (5 steps) → localStorage
2. Pre-Audit: Dataset inspection + proxy detection
3. Analysis: Bias metrics + EEOC compliance
4. Remediation: 3 strategies (reweighing, threshold, adversarial)
5. Post-Audit: Drift monitoring
6. Report: Explainable AI report export

**Integrations:**
- Gemini API (1,500 req/day free)
- BigQuery (1TB/month free)
- Firebase (Spark plan free)

**Deployment:** App Engine Standard (Node.js 18, F1 instances)

Show 6-step user journey, data flow from upload → analysis → remediation → monitoring, and all API connections with caching layer.
```

---

## Text-to-Diagram Direct Input

For Eraser.io's "Generate Diagram from Text" feature, use this structured format:

```
System: FairLens AI Bias Governance Platform

Components:
  Frontend:
    - React 19 App (Vite + TypeScript)
    - 6-Step Workflow UI
    - Onboarding Component
    - Scenario Selection
    - CSV Upload
    - BigQuery Connector
    - Remediation Cards
    - Report Export
    
  Backend:
    - Express Server
    - API Cache Layer (24hr)
    - /api/proxy-detection
    - /api/vertex-analyze
    - /api/advanced-audit
    - /api/remediate
    - /api/drift-detection
    
  AI Services:
    - Gemini 1.5 Flash
    - Proxy Detection
    - Bias Analysis
    - Intelligent Fallback
    
  Data:
    - BigQuery (EEOC metrics)
    - Firebase Firestore
    - Firebase Auth
    - localStorage
    
  External:
    - Google Cloud APIs
    - COMPAS Dataset

Flows:
  User -> Onboarding -> Main App
  User -> Upload CSV -> PapaParse -> Analysis
  User -> Select Scenario -> Configure -> Run Analysis
  Analysis -> Gemini API -> Proxy Detection
  Analysis -> BigQuery -> Bias Metrics
  Analysis -> Remediation -> Results
  Results -> Firebase -> Audit Trail
  Results -> Export Report

Architecture Style: Modern microservices with free tier optimization
```

---

## Tips for Using in Eraser.io

1. Go to https://eraser.io
2. Click "New Diagram"
3. Select "AI Generate"
4. Paste the complete prompt above
5. Adjust layout as needed
6. Add icons from their library:
   - React logo for frontend
   - Database icon for BigQuery
   - Cloud icon for Firebase
   - Brain/AI icon for Gemini
   - Shield icon for compliance

## Key Elements to Highlight in Diagram

1. **Free Tier Indicators**: Show which components are free
2. **Data Flow**: Arrows showing CSV → Parse → Analyze → Report
3. **6-Step Journey**: Visual workflow from onboarding to report
4. **API Caching**: Show cache layer between Backend and Gemini
5. **Compliance Badges**: EEOC, Title VII, EU AI Act labels

---

## Simplified Visual Structure for Manual Drawing

If AI generation doesn't work perfectly, manually create:

```
┌─────────────────────────────────────────────────────────────┐
│                     USER BROWSER                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Onboarding  │→ │  Main App    │→ │   Report     │      │
│  │  (5 steps)   │  │  (6 steps)   │  │   Export     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              EXPRESS BACKEND (Node.js)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  API Cache   │  │  API Routes  │  │   Fallback   │       │
│  │  (24hr TTL)  │  │  (/api/*)    │  │   Logic      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
         │                    │                    │
         ↓                    ↓                    ↓
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  GEMINI AI   │    │  BIGQUERY    │    │  FIREBASE    │
│  (Proxy/Bias)│    │  (EEOC Data) │    │  (Auth/DB)   │
│  FREE TIER   │    │  FREE TIER   │    │  SPARK PLAN  │
└──────────────┘    └──────────────┘    └──────────────┘
```
