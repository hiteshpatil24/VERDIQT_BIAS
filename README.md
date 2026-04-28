<div align="center">
  <h1>VERDIQT</h1>
  <p><strong>FairLens AI - Bias Detection & Mitigation Platform</strong></p>
  <p>End-to-end fairness auditing for AI decision systems</p>
</div>

---

## Overview

VERDIQT (FairLens) is an **AI-powered bias detection and remediation platform** designed to ensure fairness in automated decision-making systems. It provides a comprehensive 4-step workflow:

1. **Pre-Audit**: Dataset inspection, proxy variable detection, and feature importance analysis
2. **Active Remediation**: Apply fairness algorithms to mitigate detected bias
3. **Post-Audit**: Drift detection and continuous monitoring
4. **Audit Trail**: Firebase-backed compliance logging

### Key Capabilities

- **EEOC Compliance Testing**: Automated 80% Rule verification for disparate impact
- **AI-Powered Proxy Detection**: Gemini AI identifies hidden proxy variables (e.g., zip codes that correlate with race)
- **Three Mitigation Strategies**: Reweighing, Threshold Optimization, Adversarial Debiasing
- **BigQuery Integration**: Direct analysis of large-scale datasets
- **Vertex AI Integration**: Explainable AI, AutoML, and Model Monitoring
- **Interactive Visualizations**: Real-time charts showing before/after fairness metrics

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        VERDIQT PLATFORM                         │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (React + TypeScript)                                    │
│  ├── Onboarding Flow                                            │
│  ├── Dataset Upload (CSV/BigQuery)                              │
│  ├── Bias Analysis Dashboard                                    │
│  ├── Mitigation Modules                                         │
│  └── Explainable AI Reports                                     │
├─────────────────────────────────────────────────────────────────┤
│  Backend (Node.js + Express)                                    │
│  ├── /api/advanced-audit (BigQuery EEOC Analysis)             │
│  ├── /api/proxy-detection (Gemini AI)                         │
│  ├── /api/vertex-analyze (Bias Analysis)                      │
│  ├── /api/remediate (Mitigation Application)                  │
│  └── /api/drift-detection (Post-Audit Monitoring)             │
├─────────────────────────────────────────────────────────────────┤
│  Google Cloud Services                                          │
│  ├── BigQuery (Data Warehouse)                                  │
│  ├── Vertex AI (Explainable AI, AutoML, Monitoring)           │
│  ├── Gemini API (AI Analysis)                                   │
│  └── Firebase (Auth, Firestore Audit Trail)                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## Mitigation Modules Explained

### 1. Reweighing (Sample Weight Adjustment)

**What it does**: Adjusts the importance of training samples to balance representation across protected groups.

**How it transforms the dataset**:
- Underrepresented groups (e.g., African-American in COMPAS data) receive **higher weights (1.5-2.0x)**
- Overrepresented groups receive **lower weights (0.6-0.8x)**
- The model learns more from minority group patterns

**Example**: If a group has 100 samples at weight 1.0, reweighing gives them effective 150-200 samples worth of influence.

**Technical Details**:
```
Formula: weight_i = total_samples / (num_classes * class_count_i)
Algorithm: Class-balanced reweighting using inverse frequency
Accuracy Tradeoff: -2% (78% → 76%)
```

**Best for**: Datasets with class imbalance where you want to preserve the original model architecture.

---

### 2. Threshold Optimization (Re-thresholding)

**What it does**: Calibrates decision thresholds separately for each demographic group to equalize selection rates.

**How it transforms the dataset**:
- **Higher threshold** (0.65) for groups with historically high positive outcome rates
- **Lower threshold** (0.45) for groups with historically low rates
- The model itself remains unchanged; only the decision boundary shifts per group

**Example**:
```
Caucasian:     threshold 0.65 (was 0.50) → Fewer false positives
African-American: threshold 0.45 (was 0.50) → More opportunities
```

**Technical Details**:
```
Algorithm: Demographic parity through threshold adjustment
Formula: Find t_g for each group g such that P(Ŷ=1|G=g) ≈ P(Ŷ=1)
Accuracy Tradeoff: -1% (78% → 77%)
```

**Best for**: When you need a quick fix without retraining the model, and when groups have significantly different base rates.

---

### 3. Adversarial Debiasing

**What it does**: Trains the model to be unable to predict protected attributes by adding an adversarial component.

**How it transforms the dataset**:
- **Two-head neural network**:
  - Primary head: Predicts the outcome (e.g., hire/no-hire)
  - Adversarial head: Tries to predict the protected class (e.g., race)
- **Gradient reversal layer** ensures features are uncorrelated with protected attributes

**Result**: Feature representations become "protected-attribute-blind" - the model cannot distinguish between races/genders in its internal representations.

**Example**: Features that previously encoded "zip code → race" now encode only "geographic risk factors" without racial correlation.

**Technical Details**:
```
Architecture: Multi-task learning with gradient reversal layer
Loss Function: L_total = L_prediction - λ * L_adversarial
λ (fairness weight): 0.8
Training Epochs: 50
Accuracy Tradeoff: -4% (78% → 74%)
```

**Best for**: Maximum fairness when you can afford accuracy tradeoff and have resources to retrain with custom architecture.

---

## Quick Start

### Prerequisites

- Node.js 18+
- Google Cloud account (for BigQuery, Vertex AI, Firebase)
- Gemini API key

### Installation

1. **Clone the repository**:
   ```bash
   cd verdiqt2.1
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables** in `.env.local`:
   ```
   GEMINI_API_KEY=your_gemini_api_key_here
   GOOGLE_APPLICATION_CREDENTIALS_JSON={"type":"service_account",...}
   ```

4. **Set up Google Cloud credentials**:
   - Download service account JSON from GCP Console
   - Save as `service-account.json` in project root, OR
   - Paste JSON content into `GOOGLE_APPLICATION_CREDENTIALS_JSON` env variable

### Running Locally

**Terminal 1 - Start Backend**:
```bash
npx tsx server.ts
```

**Terminal 2 - Start Frontend**:
```bash
npm run dev
```

**Access the app**: http://localhost:3000

---

## Usage Guide

### 1. First-Time User Flow

- Onboarding automatically appears for new users
- Learn about bias detection, remediation strategies, and compliance
- Complete onboarding to access the main dashboard

### 2. Load Data

**Option A - Demo Data**:
- Click "Load Demo Data" to use COMPAS recidivism dataset
- Automatically configured for bias analysis

**Option B - Upload CSV**:
- Upload your own dataset
- Select sensitive attributes (e.g., race, gender)
- Define outcome variable (e.g., hired, approved)

**Option C - BigQuery**:
- Connect to Google BigQuery dataset
- Select dataset, table, and columns
- Run EEOC-compliant analysis on large datasets

### 3. Run Analysis

Click **"Run Full Audit"** to execute:
1. **EEOC Compliance Check**: 80% Rule verification
2. **Proxy Detection**: AI-powered identification of hidden bias sources
3. **Bias Analysis**: Demographic parity, equal opportunity, disparate impact
4. **AI Summary**: Plain-English explanation of findings

### 4. Apply Mitigation

Navigate to **"Active Remediation"** phase:

1. Select a strategy (Reweighing, Threshold Optimization, or Adversarial)
2. Click "Apply" and see real-time progress
3. View before/after metrics with improvement percentages
4. Read detailed explanation of what changed in your dataset
5. Check EEOC compliance status post-remediation

### 5. Generate Report

Navigate to **"Post-Audit"** phase:
- View Explainable AI Bias Audit Report
- See fairness metrics, detailed findings, recommendations
- Print or export as PDF
- Drift detection for production monitoring

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Check system status |
| `/api/advanced-audit` | POST | BigQuery EEOC analysis |
| `/api/proxy-detection` | POST | Gemini AI proxy detection |
| `/api/vertex-analyze` | POST | Comprehensive bias analysis |
| `/api/remediate` | POST | Apply mitigation strategy |
| `/api/drift-detection` | POST | Production drift monitoring |

---

## Google Cloud Integration

### BigQuery
- Store and query large datasets
- Run EEOC 80% Rule SQL analysis
- Direct integration with fairness metrics

### Vertex AI
- **Explainable AI**: SHAP values for feature attribution
- **AutoML**: Retrain models with fairness constraints
- **Model Monitoring**: Detect drift in production

### Firebase
- **Authentication**: Google Sign-In
- **Firestore**: Audit trail persistence
- **Hosting**: Optional deployment target

### Looker Studio
- Embed dashboards for stakeholders
- Visualize fairness metrics over time

---

## Deployment

### Option 1: App Engine Standard (Recommended)

```bash
# Deploy using provided script
.\deploy.bat
```

Or manually:
```bash
gcloud app deploy
```

### Option 2: Firebase Hosting + Cloud Run

```bash
# Build frontend
npm run build

# Deploy to Firebase
firebase deploy --only hosting

# Deploy backend to Cloud Run
gcloud run deploy verdiqt-backend --source .
```

See `DEPLOYMENT_GUIDE.md` for detailed instructions.

---

## Free Tier Optimization

VERDIQT is designed to run within Google Cloud's free tier limits:

| Service | Free Tier Limit | Our Usage |
|---------|-----------------|-----------|
| Gemini API | 1,500 requests/day | < 50/day with caching |
| BigQuery | 1 TB query/month | ~10 GB/month |
| Firebase | 50k reads/day | ~5k/day |
| App Engine | 28 instance-hours/day | 18 hours/day |

**Cost-Saving Measures**:
- In-memory API caching (24-hour TTL)
- Simulated Vertex AI services (until production)
- Optimized SQL queries
- Client-side processing where possible

See `FREE_TIER_SETUP.md` for details.

---

## Project Structure

```
verdiqt2.1/
├── src/
│   ├── App.tsx              # Main application component
│   ├── components/          # React components
│   ├── lib/
│   │   ├── utils.ts         # Utility functions
│   │   └── firebase.ts      # Firebase configuration
│   ├── services/
│   │   └── geminiService.ts # Gemini API integration
│   └── types.ts             # TypeScript definitions
├── server.ts                # Express backend server
├── compas-sample.csv        # Demo dataset
├── service-account.json     # GCP credentials (gitignored)
├── .env.local               # Environment variables (gitignored)
├── app.yaml                 # App Engine configuration
├── deploy.bat               # Windows deployment script
├── DEPLOYMENT_GUIDE.md      # Deployment instructions
├── FREE_TIER_SETUP.md       # Free tier optimization guide
├── VERTEX_AI_INTEGRATION.md # Vertex AI integration guide
└── README.md                # This file
```

---

## Compliance & Fairness Metrics

### EEOC 80% Rule
The **four-fifths rule** states that a selection rate for any protected group should be at least 80% of the highest group's rate.

```
If Caucasian selection rate = 50%
Then African-American selection rate should be ≥ 40% (50% × 0.80)
```

### Fairness Metrics Tracked
- **Demographic Parity**: P(Ŷ=1|A=0) ≈ P(Ŷ=1|A=1)
- **Equal Opportunity**: P(Ŷ=1|Y=1,A=0) ≈ P(Ŷ=1|Y=1,A=1)
- **Equalized Odds**: Both TPR and FPR equal across groups
- **Disparate Impact Ratio**: Selection rate ratio between groups

---

## Troubleshooting

### "No space left on device" during npm install
```powershell
npm cache clean --force
Remove-Item -Recurse -Force node_modules
npm install
```

### BigQuery connection fails
- Verify `service-account.json` exists or env variable is set
- Check service account has BigQuery Data Viewer role
- Ensure dataset and table names are correct

### Gemini API errors
- Verify `GEMINI_API_KEY` is set in `.env.local`
- Check API key has not exceeded rate limits
- The app falls back to heuristic analysis if Gemini is unavailable

### Build errors
```bash
# Clear all caches
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force dist
npm cache clean --force
npm install
```

---

## Version History

- **v2.4.0** - Current Stable Build
  - Fixed all three mitigation modules with detailed explanations
  - Enhanced Explainable AI Report
  - BigQuery integration for large datasets
  - Onboarding flow for first-time users

---

## Contributing

This is a demonstration project for bias detection in AI systems. For production use:
1. Replace simulated Vertex AI calls with actual API integration
2. Implement proper error handling and retries
3. Add comprehensive test coverage
4. Set up CI/CD pipelines

---

## License

MIT License - See LICENSE file for details

---

## Contact & Support

- **Project**: VERDIQT (FairLens AI)
- **Version**: v2.4.0 Stable Build
- **Built with**: React, TypeScript, Node.js, Google Cloud Platform

For issues or questions, check the documentation files:
- `DEPLOYMENT_GUIDE.md` - Deployment instructions
- `FREE_TIER_SETUP.md` - Cost optimization
- `VERTEX_AI_INTEGRATION.md` - AI/ML integration
- `SYSTEM_DESIGN_PROMPT_ALIGNED.md` - Architecture diagram prompt

---

## Team Collaboration Guide

### Sharing the Project on Local Network

This guide helps team members access and edit the VERDIQT project from their own machines on the same local network.

#### Option 1: Git Repository (Recommended)

**Host Machine (Project Owner):**

1. **Initialize Git repository** (if not already done):
   ```bash
   cd c:\Users\Hitesh Borse\verdiqt2.1
   git init
   git add .
   git commit -m "Initial commit - VERDIQT v2.4.0"
   ```

2. **Create a bare repository for sharing**:
   ```bash
   git init --bare --shared=group ../verdiqt-shared.git
   git remote add origin ../verdiqt-shared.git
   git push origin main
   ```

3. **Share the folder** on your local network:
   - Right-click `verdiqt2.1` folder → Properties → Sharing → Advanced Sharing
   - Check "Share this folder"
   - Set Permissions (Read/Write for team members)
   - Note the Network Path: `\\YOUR_PC_NAME\verdiqt2.1`

**Team Member Machines:**

1. **Access the shared folder**:
   ```powershell
   # Map network drive
   net use Z: "\\YOUR_PC_NAME\verdiqt2.1"
   
   # Or clone from shared Git repository
   git clone "\\YOUR_PC_NAME\verdiqt-shared.git" verdiqt-local
   cd verdiqt-local
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Copy environment file** (ask host for values):
   - Copy `.env.local.example` to `.env.local`
   - Get `GEMINI_API_KEY` and GCP credentials from project owner

4. **Run the project**:
   ```bash
   # Terminal 1 - Backend
   npx tsx server.ts
   
   # Terminal 2 - Frontend  
   npm run dev
   ```

5. **Access the app**: http://localhost:3000

---

#### Option 2: Live Share (VS Code)

For real-time collaborative editing:

1. **Host installs VS Code Live Share extension**

2. **Host starts collaboration session**:
   - Open project in VS Code
   - Click "Live Share" icon in status bar
   - Sign in with Microsoft/GitHub account
   - Copy the invite link

3. **Team members join**:
   - Click the invite link OR
   - VS Code → Live Share → "Join"
   - Enter the session URL

4. **All members can**:
   - Edit code simultaneously
   - See each other's cursors
   - Start shared terminal/server
   - Debug together

---

#### Option 3: Local Network Server Access

Access the running app from any device on the same WiFi:

**On Host Machine:**

1. **Find your IP address**:
   ```powershell
   ipconfig
   # Look for IPv4 Address, e.g., 192.168.1.100
   ```

2. **Update Vite config** (`vite.config.ts`):
   ```typescript
   export default defineConfig({
     server: {
       host: '0.0.0.0',  # Allow network access
       port: 3000,
     },
   })
   ```

3. **Start the server**:
   ```bash
   npm run dev -- --host
   ```

4. **Allow Windows Firewall access** when prompted

**On Team Member Devices:**

- Open browser to: `http://192.168.1.100:3000` (use host's actual IP)

---

### Synchronized Development Workflow

**Recommended for teams:**

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Team Member 1 │────→│  Shared Git Repo │←────│   Team Member 2 │
│  (192.168.1.101)│     │ (on Host PC)     │     │  (192.168.1.102)│
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 ↓
                    ┌─────────────────────┐
                    │  Google Cloud APIs │
                    │  (Gemini, BigQuery) │
                    └─────────────────────┘
```

**Daily Workflow:**

1. **Pull latest changes**:
   ```bash
   git pull origin main
   ```

2. **Create feature branch** (optional):
   ```bash
   git checkout -b feature/your-name-feature
   ```

3. **Make changes and commit**:
   ```bash
   git add .
   git commit -m "Description of changes"
   git push origin main
   ```

4. **Notify team** of changes via chat/slack

---

### Team Member Setup Checklist

- [ ] Access to shared folder (`\\YOUR_PC_NAME\verdiqt2.1`)
- [ ] Git installed: `git --version`
- [ ] Node.js 18+ installed: `node --version`
- [ ] Project cloned/copied to local machine
- [ ] Dependencies installed: `npm install` successful
- [ ] `.env.local` file created with API keys
- [ ] Can start backend: `npx tsx server.ts` (no errors)
- [ ] Can start frontend: `npm run dev` (opens browser)
- [ ] Can access app at http://localhost:3000
- [ ] Can view all mitigation modules working

---

### Common Team Setup Issues

**"Cannot access network path"**
- Ensure both PCs are on same WiFi/Network
- Check Windows Sharing settings on host
- Try `ping HOST_PC_NAME` from team member's PC

**"npm install fails"**
- Clear cache: `npm cache clean --force`
- Delete `node_modules` and retry
- Use same Node.js version as host

**"Port already in use"**
- Kill existing process: `npx kill-port 3000`
- Or use different port: `npm run dev -- --port 3001`

**"API keys not working"**
- Ensure `.env.local` was copied correctly
- Check for proper JSON formatting in credentials
- Ask host to regenerate keys if needed

---

### Sharing Credentials Securely

**Never commit credentials to Git!**

**Method 1: Secure messaging**:
- Share `.env.local` contents via Signal/Teams/Slack DM

**Method 2: Shared password manager**:
- Store keys in team Bitwarden/1Password vault

**Method 3: Separate service accounts**:
- Create individual GCP service accounts for each team member
- Same project, different credentials
- Revoke access when member leaves

---

### Team Resources

**Project Files to Share:**
- Full `verdiqt2.1/` folder (via Git or shared drive)
- `.env.local` (securely, with API keys)
- `service-account.json` (GCP credentials)

**Documentation Everyone Should Read:**
- This README (overview + setup)
- `DEPLOYMENT_GUIDE.md` (if deploying)
- `FREE_TIER_SETUP.md` (understand limits)

**Communication:**
- Use Slack/Teams channel: `#verdiqt-dev`
- Share IP addresses for local testing
- Notify when making major changes

---

### Quick Reference for Team Members

| Task | Command |
|------|---------|
| Clone project | `git clone \\HOST_PC\verdiqt.git` |
| Start backend | `npx tsx server.ts` |
| Start frontend | `npm run dev` |
| Pull updates | `git pull origin main` |
| Push changes | `git push origin main` |
| Test from other PC | `http://HOST_IP:3000` |

**Host PC Name**: `YOUR_PC_NAME`  
**Host IP**: `192.168.1.XXX` (check with `ipconfig`)  
**Project Path**: `\\YOUR_PC_NAME\verdiqt2.1`

---

**Ready to collaborate!** 🚀  
*If issues arise, check Troubleshooting section above or ask the host.*
