# System Design Prompt for FairLens - Aligned with Original Vision

## Complete Eraser.io Prompt

Copy and paste this into Eraser.io AI prompt generator:

```
Create a comprehensive end-to-end system architecture diagram for "FairLens" - an AI Bias Audit and Governance Platform that closes the loop between detection, remediation, and monitoring.

## CORE VALUE PROPOSITION
"Computer programs make life-changing decisions about jobs, loans, medical care. If they learn from flawed historical data, they amplify discrimination. FairLens thoroughly inspects datasets and models for hidden unfairness, measures bias, flags issues, and FIXES harmful bias before systems impact real people."

## 4-STEP END-TO-END WORKFLOW

### STEP 1: PRE-AUDIT (Dataset Inspection)
Components:
- Dataset Upload Module (CSV via PapaParse or BigQuery connector)
- Built-in Demo Datasets (COMPAS recidivism, Adult Income, resume screening)
- Gemini 1.5 Pro Schema Analysis (identifies protected attributes: race, gender, age)
- Vertex AI Explainable AI (SHAP values - feature importance showing WHY model is biased)
- Proxy Variable Detection (zip code → race, education → socioeconomic status)
- Statistical Bias Metrics (demographic parity, equalized odds, disparate impact ratio)
- BigQuery Storage and Querying (large dataset statistical computation)

Data Flow: User uploads COMPAS → Gemini analyzes schema → Identifies "race", "age" as protected → Flags "priors_count", "charge_degree" as proxies → Vertex Explainable AI shows feature importance → BigQuery computes EEOC 80% Rule metrics

### STEP 2: ACTIVE REMEDIATION (The Fix - Not Just Flag)
Components:
- AI-Powered Fix Recommendations (Gemini reasons which remediation fits bias pattern)
- Three Remediation Strategies:
  * Reweighing: Sample weight adjustment (+15-25% DI improvement)
  * Threshold Optimization: Output calibration per demographic group (+10-15% parity)
  * Adversarial Debiasing: Fairness constraints during training (+20-30% fairness)
- Vertex AI AutoML Model Retraining (with selected fairness constraints)
- Before/After Metrics Comparison (real improvement validation)

AI Load-Bearing: Gemini reasons about interaction between bias type, dataset structure, and model architecture to recommend the RIGHT fix. Rule-based systems cannot do this.

### STEP 3: POST-AUDIT (Outcome Monitoring)
Components:
- Vertex AI Model Monitoring (statistical drift detection in production)
- Prediction Distribution Tracking over time
- Bias Drift Alerts (high/medium/low severity)
- Gemini Plain-English Drift Explanation ("Model shows 23% drift in race-related predictions")
- Retraining Triggers (automated alerts when bias returns)

This closes the pre/post audit loop explicitly.

### STEP 4: AUDIT TRAIL DASHBOARD
Components:
- Firebase Firestore (timestamped audit history)
- Timestamped Records: what bias found → what fix applied → post-fix metrics
- EU AI Act Compliance Records
- Explainable AI Report Generation with:
  * Executive Summary
  * Fairness Metrics Dashboard
  * Bias Analysis by Protected Group
  * Proxy Variable Analysis
  * Remediation Results (before/after)
  * AI-Generated Insights
  * Governance Recommendations
- Looker Studio Embedded Visualizations (bias metrics charts)

## GOOGLE CLOUD SERVICES ARCHITECTURE

### 1. Gemini 1.5 Pro (generativelanguage.googleapis.com)
- Why necessary: Reads semantic meaning of column names - "zip code" understood as race proxy
- Functions:
  * Proxy variable detection from schema context
  * Plain-English audit report generation
  * Remediation strategy reasoning (which fix fits which bias pattern)
  * Drift explanation in natural language
- Free Tier: 1,500 requests/day

### 2. Vertex AI Explainable AI
- Why necessary: SHAP values show WHY model is biased, not just THAT it is
- Functions:
  * Feature attribution analysis
  * Identify bias-driving features
  * "c_charge_degree contributes +18% to racial bias"
- Integration: Called during pre-audit analysis

### 3. Vertex AI AutoML
- Why necessary: Retrains model with fairness constraints applied
- Functions:
  * Model training with demographic parity constraints
  * Model training with equalized odds constraints
  * Lightweight model deployment
  * Before/after metrics validation
- Integration: Called during active remediation step

### 4. Vertex AI Model Monitoring
- Why necessary: Detects bias drift in production over time
- Functions:
  * Statistical distribution shift detection
  * Prediction drift alerts
  * Feature drift monitoring
  * Automated retraining triggers
- Integration: Post-audit continuous monitoring

### 5. BigQuery (Enterprise Data Warehouse)
- Why necessary: Storing and querying large datasets for statistical bias metrics
- Functions:
  * EEOC 80% Rule compliance queries
  * Disparate impact ratio calculations across millions of records
  * Demographic parity statistical tests
  * COMPAS and Adult Income dataset storage
- Free Tier: 1TB query data/month, 10GB storage

### 6. Looker Studio (Embedded Analytics)
- Why necessary: Bias metric visualizations that non-technical users understand
- Functions:
  * Impact Distribution charts (selection rates by group)
  * Disparate Impact Ratio dashboards
  * Before/After remediation comparison charts
  * Drift monitoring time-series graphs
- Integration: Embedded in analysis and report views

### 7. Firebase (Application Infrastructure)
- Why necessary: Real-time audit trail, auth, cross-platform UI
- Components:
  * Firebase Auth: Google OAuth for user management
  * Firestore: Audit history, remediation records, timestamps
  * Real-time sync for dashboard updates
- Plan: Spark (free tier)

## TECHNICAL ARCHITECTURE LAYERS

### FRONTEND LAYER
- React 19 + TypeScript + Vite
- TailwindCSS (brand colors: emerald/sky/slate)
- Framer Motion (animations)
- Recharts (charts) + Looker Studio embeds
- Lucide React (icons)
- 6-Step Wizard Interface:
  1. Onboarding (5-step guided tour)
  2. Data Source Selection
  3. Configuration
  4. Analysis with visualizations
  5. Remediation with strategy cards
  6. Report with export/print

### BACKEND LAYER
- Express.js + TypeScript
- API Endpoints:
  * /api/proxy-detection (Gemini-powered)
  * /api/vertex-analyze (Vertex AI + Gemini)
  * /api/advanced-audit (BigQuery EEOC queries)
  * /api/remediate (Vertex AutoML integration)
  * /api/drift-detection (Vertex Monitoring)
- In-memory caching (24hr TTL) for API cost optimization
- CORS configuration for security

### DATA STORAGE LAYER
- BigQuery: Large-scale bias metric computation
- Firebase Firestore: Audit trail, user data, session state
- localStorage: Onboarding completion status
- CSV Files: COMPAS, Adult Income datasets

### AI/ML SERVICES LAYER
- Gemini API: Reasoning, analysis, explanations
- Vertex AI Explainable AI: Feature attribution
- Vertex AI AutoML: Fair model retraining
- Vertex AI Model Monitoring: Production drift detection

### VISUALIZATION LAYER
- Looker Studio: Enterprise dashboards
- Recharts: Impact Distribution, Before/After comparisons
- Custom components: EEOC compliance indicators

## DATA FLOW ARCHITECTURE

```
USER → Onboarding → Main App
  ↓
Upload Dataset (CSV/BigQuery)
  ↓
PRE-AUDIT:
  ├─→ Gemini: Schema analysis, proxy detection
  ├─→ Vertex Explainable AI: Feature importance (SHAP)
  ├─→ BigQuery: EEOC 80% Rule calculations
  └─→ Looker Studio: Bias visualizations
  ↓
ANALYSIS RESULTS: "2.3x approval rate disparity found"
  ↓
ACTIVE REMEDIATION:
  ├─→ Gemini: Recommends specific fix
  ├─→ User selects strategy (Reweighing/Threshold/Adversarial)
  ├─→ Vertex AutoML: Retrains with fairness constraints
  └─→ Before/After metrics: 0.48 → 0.91 parity improvement
  ↓
POST-AUDIT MONITORING:
  ├─→ Vertex Model Monitoring: Drift detection
  ├─→ BigQuery: Continuous metric tracking
  ├─→ Gemini: Plain-English drift alerts
  └─→ Looker Studio: Time-series dashboards
  ↓
AUDIT TRAIL:
  ├─→ Firebase: Timestamped records
  ├─→ EU AI Act compliance documentation
  └─→ Explainable AI Report (export/print)
```

## REAL DATASETS INTEGRATION

### COMPAS Recidivism Dataset (Built-in)
- Columns: race, age, sex, priors_count, charge_degree, is_recid
- Bias documented: Black defendants flagged at 2x rate
- Use case: Criminal justice bias detection

### Adult Income Dataset (Built-in)
- Columns: age, education, race, sex, income
- Bias documented: Gender pay gap, racial income disparity
- Use case: Employment/lending bias detection

### Resume Screening Dataset (Future)
- Columns: gender indicators, education, experience, callbacks
- Bias documented: Gender discrimination in hiring
- Use case: HR bias detection

All datasets are public, well-documented as biased, and immediately credible for demos.

## COMPLIANCE & GOVERNANCE FRAMEWORK

### EEOC 80% Rule
- Disparate impact ratio ≥ 80% required
- Automatic Pass/Fail classification
- Legal compliance reporting

### Title VII Civil Rights Act
- Prohibits employment discrimination
- Audit documentation for legal defense

### EU AI Act
- Risk assessment requirements
- Human oversight documentation
- Transparency obligations

### Audit Trail Requirements
- Timestamped bias detection records
- Remediation action logs
- Post-fix metric validation
- Regulatory submission ready

## FREE TIER OPTIMIZATION

### Cost Management (All Free)
- Gemini API: 1,500 requests/day free tier
- BigQuery: 1TB queries/month free tier
- Firebase: Spark plan (free)
- Vertex AI Explainable AI: Limited free tier
- Looker Studio: Free tier available
- App Engine: 28 instance hours/day free

### Simulated Components (No Cost)
- Vertex AutoML: Simulated retraining (demo purposes)
- Model Monitoring: Simulated drift detection
- Actual production use would require paid tier

## DEPLOYMENT OPTIONS

### Option A: App Engine Standard (Recommended for Demo)
- Node.js 18 runtime
- F1 instance (free tier)
- Automatic scaling 0-1 instances
- URL: https://PROJECT_ID.uc.r.appspot.com

### Option B: Firebase + Cloud Run (Production)
- Firebase Hosting: CDN + SSL
- Cloud Run: Containerized backend
- Cloud Functions: API endpoints
- Firestore: Database

### Option C: GKE (Enterprise Scale)
- Kubernetes clusters
- Vertex AI Workbench
- BigQuery Data Warehousing
- Looker Studio Enterprise

## SECURITY & AUTHENTICATION

### User Authentication
- Firebase Auth with Google OAuth
- Session management
- Role-based access (admin/analyst/viewer)

### API Security
- Service account JSON credentials
- Environment variable isolation
- CORS whitelisting
- Rate limiting

### Data Security
- BigQuery dataset access controls
- Firestore security rules
- Encryption at rest and in transit
- Audit logging

## WHY THIS ARCHITECTURE WINS

### Why Not Simpler Approaches?
1. **Proxy Detection**: Rules fail - "zip code" looks neutral but Gemini knows it's a race proxy in US data due to historical segregation
2. **Remediation**: Rules can't reason about bias type + dataset + model architecture interaction
3. **Explanations**: Non-technical users need plain English, not statistical outputs

### AI is Structurally Necessary At Every Layer
- Gemini: Semantic understanding, reasoning, explanations
- Vertex Explainable AI: Feature attribution (SHAP values)
- Vertex AutoML: Fair model retraining
- Vertex Monitoring: Production drift detection

### No Existing Tool Does This
- IBM AI Fairness 360: Detection only, no remediation
- Google What-If Tool: Analysis only, no fix loop
- FairLens: Detection → Remediation → Monitoring → Audit Trail (complete loop)

## ANNOTATIONS FOR DIAGRAM

Add these labels to your diagram:
1. "🤖 Gemini 1.5 Pro - Semantic Reasoning"
2. "🔍 Vertex Explainable AI - SHAP Values"
3. "🎯 Vertex AutoML - Fair Retraining"
4. "📊 BigQuery - Enterprise Scale Analytics"
5. "📈 Looker Studio - Embedded Dashboards"
6. "🔥 Firebase - Real-time Audit Trail"
7. "✅ EEOC 80% Rule Compliance"
8. "🔄 Pre → Remediate → Post Audit Loop"
9. "💰 Free Tier Optimized"
10. "📱 Cross-platform UI"

## COLOR SCHEME

- Gemini/AI: Purple (#8B5CF6)
- Vertex AI: Blue (#3B82F6)
- BigQuery: Orange (#F97316)
- Looker: Green (#10B981)
- Firebase: Yellow (#F59E0B)
- Data Flow: Gray arrows with directional indicators
- Compliance: Red badges (#EF4444)
- Success: Emerald (#10B981)

## LAYOUT STRUCTURE

Left to Right Flow:
1. [User] → [Onboarding] → [Upload]
2. [Upload] → [Pre-Audit: Gemini + Vertex Explainable AI + BigQuery]
3. [Analysis] → [Remediation: Strategy → Vertex AutoML]
4. [Fix Applied] → [Post-Audit: Vertex Monitoring + Looker]
5. [Monitoring] → [Audit Trail: Firebase + Reports]

Top Section: Google Cloud Services (Gemini, Vertex AI Suite, BigQuery, Looker, Firebase)
Middle Section: Application Components (Frontend, Backend, APIs)
Bottom Section: Data Sources (COMPAS, Adult Income, User Uploads)

Create a clean, modern architecture diagram with clear separation between Pre-Audit, Active Remediation, and Post-Audit phases. Show the closed loop explicitly.
```

---

## Alternative: Shorter Version for Quick Generation

```
FairLens System Architecture - AI Bias Governance Platform

MISSION: "Inspect datasets for hidden unfairness, measure bias, flag AND FIX harmful bias before systems impact real people"

4-STEP CLOSED LOOP:
1. PRE-AUDIT: Dataset → Gemini (proxy detection) + Vertex Explainable AI (SHAP) + BigQuery (EEOC metrics) + Looker (visualizations)
2. ACTIVE REMEDIATION: Gemini (recommends fix) → Vertex AutoML (retrains with fairness) → Before/After metrics
3. POST-AUDIT: Vertex Model Monitoring (drift detection) + Looker (time-series dashboards) + Gemini (plain-English alerts)
4. AUDIT TRAIL: Firebase (timestamped records) + EU AI Act compliance + Exportable reports

GOOGLE CLOUD STACK:
- Gemini 1.5 Pro: Semantic reasoning, explanations
- Vertex Explainable AI: Feature attribution
- Vertex AutoML: Fair model retraining
- Vertex Model Monitoring: Production drift
- BigQuery: Large-scale bias metrics
- Looker Studio: Embedded dashboards
- Firebase: Auth + Firestore + Hosting

DATASETS: COMPAS recidivism, Adult Income (public, biased, credible)

WHY AI IS NECESSARY: Gemini understands "zip code" = race proxy (rules can't). Vertex shows WHY model is biased. AutoML applies fairness constraints. Monitoring catches drift.

DIFFERENTIATOR: Only tool with Detection → Remediation → Monitoring complete loop

Show 6-layer architecture: Frontend → Backend → AI Services → Data Storage → Visualization → Compliance
```

---

## Text-to-Diagram Quick Input

For Eraser.io "Text to Diagram" feature:

```
system: FairLens AI Bias Governance

user_journey:
  - Onboarding
  - Upload Dataset (CSV/BigQuery)
  - Pre-Audit Analysis
  - View Bias Results
  - Apply Remediation
  - Monitor Drift
  - Export Report

pre_audit:
  - Gemini: Proxy Detection
  - Vertex Explainable AI: SHAP Values
  - BigQuery: EEOC 80% Rule
  - Looker Studio: Visualizations

active_remediation:
  - Gemini: Fix Recommendation
  - User: Select Strategy
  - Vertex AutoML: Retrain Model
  - Validate: Before/After Metrics

post_audit:
  - Vertex Monitoring: Drift Detection
  - BigQuery: Continuous Metrics
  - Looker: Time-series Dashboards
  - Gemini: Plain-English Alerts

data_sources:
  - COMPAS Recidivism
  - Adult Income
  - User Uploads

infrastructure:
  - React Frontend
  - Express Backend
  - Firebase Auth + Firestore
  - Google Cloud APIs

compliance:
  - EEOC 80% Rule
  - Title VII
  - EU AI Act
```

This prompt ensures BigQuery, Looker Studio, and all Vertex AI services are prominently featured as per the original project vision!
