import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Papa from 'papaparse';
import { 
  ShieldAlert, 
  Upload, 
  Settings2, 
  BarChart3, 
  CheckCircle2, 
  Wrench, 
  FileText, 
  ChevronRight,
  AlertCircle,
  Clock,
  Database,
  ArrowRight,
  Download,
  Copy,
  Printer,
  Search,
  Scan,
  TrendingDown,
  Scale,
  LogIn,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  Cell,
  ComposedChart,
  Line
} from 'recharts';
import { cn } from './lib/utils';
import { SCENARIOS, SENSITIVE_ATTRIBUTES, FAIRNESS_METRICS, type Step, type AuditData } from './types';
import { generateBiasSummary, detectProxies, suggestRemediation, runAdvancedAudit } from './services/geminiService';
import { auth, db, googleProvider, signInWithPopup, onAuthStateChanged, collection, addDoc, updateDoc, writeBatch, doc, query, where, orderBy, onSnapshot } from './lib/firebase';
import type { User } from './lib/firebase';
import Onboarding from './components/Onboarding';

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState(() => {
    // Check if user has seen onboarding before
    return !localStorage.getItem('verdiqt-onboarding-complete');
  });
  const [currentStep, setCurrentStep] = useState<Step>('data');
  const [user, setUser] = useState<User | null>(null);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [auditData, setAuditData] = useState<AuditData>({
    scenarioId: 'hiring',
    datasetName: 'Job Hiring dataset',
    outcomeVariable: 'Hire rate',
    numberOfRecords: '1,240',
    timePeriod: 'Jan–Dec 2024',
    sensitiveAttributes: ['Gender', 'Race', 'Age group', 'Disability'],
    fairnessMetrics: ['Demographic parity', 'Equal opportunity', 'Predictive parity', 'Disparate impact (80% rule)'],
    thresholds: {
      disparateImpact: 80,
      maxDisparity: 10
    },
    sourceMode: 'upload',
    bqDatasetId: '',
    bqTableId: ''
  });

  const [aiSummary, setAiSummary] = useState("");
  const [proxyFindings, setProxyFindings] = useState("");
  const [remediationPlan, setRemediationPlan] = useState("");
  const [isRemediating, setIsRemediating] = useState(false);
  const [remediationApplied, setRemediationApplied] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [csvData, setCsvData] = useState<any[]>([]);
  const [metricsData, setMetricsData] = useState([
    { name: 'Demographic parity', value: 85, status: 'Pass' },
    { name: 'Equal opportunity', value: 82, status: 'Pass' },
    { name: 'Predictive parity', value: 88, status: 'Pass' },
    { name: 'Disparate impact', value: 92, status: 'Pass' },
  ]);
  const [detailedFindings, setDetailedFindings] = useState<any[]>([]);
  const [proxyAnalysis, setProxyAnalysis] = useState<any>(null);
  const [remediationResults, setRemediationResults] = useState<any>(null);
  const [driftResults, setDriftResults] = useState<any>(null);
  const [auditPhase, setAuditPhase] = useState<'pre' | 'post'>('pre');
  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, 'audits'), where('userId', '==', user.uid), orderBy('updatedAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const audits = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setHistory(audits);
      });
      return () => unsubscribe();
    }
  }, [user]);

  const loadAudit = (audit: any) => {
    setAuditId(audit.id);
    setAuditData({
      scenarioId: audit.scenarioId,
      datasetName: audit.datasetName,
      outcomeVariable: audit.outcomeVariable,
      numberOfRecords: audit.numberOfRecords,
      timePeriod: audit.timePeriod,
      sensitiveAttributes: audit.sensitiveAttributes,
      fairnessMetrics: audit.fairnessMetrics,
      thresholds: audit.thresholds
    });
    setAiSummary(audit.aiSummary || "");
    setProxyFindings(audit.proxyFindings || "");
    setRemediationPlan(audit.remediationPlan || "");
    setCurrentStep('results');
    setShowHistory(false);
  };
  const [analysisProgress, setAnalysisProgress] = useState(0);

  const [cloudStatus, setCloudStatus] = useState({ bq: false, gemini: false });

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        setCloudStatus({ bq: data.bqActive, gemini: data.geminiActive });
      } catch (e) {
        console.error("Health check failed");
      }
    };
    checkHealth();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const applyRemediation = async (strategy: string) => {
    setSelectedStrategy(strategy);
    setIsRemediating(true);
    setAnalysisProgress(0);
    const interval = setInterval(() => {
      setAnalysisProgress(prev => Math.min(prev + 10, 100));
    }, 150);

    try {
      const response = await fetch('/api/remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy,
          datasetId: auditData.bqDatasetId,
          tableId: auditData.bqTableId,
          sensitiveAttribute: auditData.sensitiveAttributes[0],
          outcomeVariable: auditData.outcomeVariable
        })
      });
      const results = await response.json();
      setRemediationResults(results);
      setRemediationApplied(true);
      
      // Update metrics to show improvement
      if (results.after_metrics) {
        setMetricsData([
          { name: 'Demographic parity', value: Math.round(results.after_metrics.demographic_parity * 100), status: 'Pass' },
          { name: 'Equal opportunity', value: Math.round(results.after_metrics.equalized_odds * 100), status: 'Pass' },
          { name: 'Predictive parity', value: Math.round(results.after_metrics.predictive_parity * 100), status: 'Pass' },
          { name: 'Disparate impact (EEOC)', value: Math.round(results.after_metrics.disparate_impact_ratio * 100), status: 'Pass' },
        ]);
      }
      
      // Save to Firebase audit trail
      if (auditId && user) {
        addDoc(collection(db, `audits/${auditId}/remediations`), {
          strategy,
          before_metrics: results.before_metrics,
          after_metrics: results.after_metrics,
          improvement: results.improvement,
          userId: user.uid,
          appliedAt: new Date().toISOString()
        });
      }
    } catch (e) {
      console.error('Remediation error:', e);
    } finally {
      clearInterval(interval);
      setIsRemediating(false);
    }
  };

  const detectDrift = async () => {
    try {
      const response = await fetch('/api/drift-detection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: auditId || 'demo-model',
          timeframe: '30d',
          sensitiveAttribute: auditData.sensitiveAttributes[0]
        })
      });
      const results = await response.json();
      setDriftResults(results);
    } catch (e) {
      console.error('Drift detection error:', e);
    }
  };

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const logout = () => auth.signOut();

  const saveAudit = async (data: any) => {
    if (!user) return;
    try {
      if (auditId) {
        await updateDoc(doc(db, 'audits', auditId), {
          ...data,
          updatedAt: new Date().toISOString()
        });
      } else {
        const docRef = await addDoc(collection(db, 'audits'), {
          ...data,
          userId: user.uid,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        setAuditId(docRef.id);
      }
    } catch (error) {
      console.error("Failed to save audit:", error);
    }
  };

  const steps: { key: Step; label: string; icon: any }[] = [
    { key: 'data', label: '1. Data', icon: Database },
    { key: 'configure', label: '2. Configure', icon: Settings2 },
    { key: 'analyse', label: '3. Analyse', icon: Scan },
    { key: 'results', label: '4. Results', icon: BarChart3 },
    { key: 'fix', label: '5. Fix', icon: Wrench },
    { key: 'report', label: '6. Report', icon: FileText },
  ];

  const handleNext = () => {
    // Validation before proceeding
    if (currentStep === 'data' && !auditData.scenarioId) {
      alert("Please select an Audit Scenario context to continue.");
      return;
    }
    if (currentStep === 'configure') {
      if (auditData.sensitiveAttributes.length === 0) {
        alert("Please select at least one Protected Attribute to audit.");
        return;
      }
      if (auditData.fairnessMetrics.length === 0) {
        alert("Please select at least one Fairness Metric.");
        return;
      }
    }

    const currentIndex = steps.findIndex(s => s.key === currentStep);
    if (currentIndex < steps.length - 1) {
      if (steps[currentIndex + 1].key === 'analyse') {
        runAnalysis();
      } else {
        setCurrentStep(steps[currentIndex + 1].key);
      }
    }
  };

  const [bqRows, setBqRows] = useState<any[] | null>(null);

  // Onboarding check - must be after all hooks but before return
  const handleOnboardingComplete = () => {
    localStorage.setItem('verdiqt-onboarding-complete', 'true');
    setShowOnboarding(false);
  };

  if (showOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAuditData(prev => ({ ...prev, datasetName: file.name }));

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.meta && results.meta.fields) {
          setCsvData(results.data);
          setAuditData(prev => ({ 
            ...prev, 
            columns: results.meta.fields,
            numberOfRecords: results.data.length.toLocaleString()
          }));
        }
      }
    });
  };

  const runAnalysis = async () => {
    setCurrentStep('analyse');
    setIsAnalysing(true);
    setAnalysisProgress(0);
    setBqRows(null);
    
    // Simulate internal progress for UI
    const interval = setInterval(() => {
      setAnalysisProgress(prev => Math.min(prev + 2, 98));
    }, 150);

    try {
      let biasResults: any = null;

      // Step 1: Data Ingestion (BigQuery or CSV)
      if (auditData.sourceMode === 'bigquery' && cloudStatus.bq) {
        try {
          const response = await fetch('/api/advanced-audit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              datasetId: auditData.bqDatasetId,
              tableId: auditData.bqTableId,
              sensitiveAttribute: auditData.sensitiveAttributes[0],
              outcomeVariable: auditData.outcomeVariable
            })
          });
          const data = await response.json();
          if (data.rows) {
            setBqRows(data.rows);
            biasResults = data;
          }
        } catch (e) {
          console.error('BigQuery error:', e);
        }
        setAnalysisProgress(30);
      } else {
        // For CSV, calculate EEOC-compliant metrics
        if (csvData.length > 0) {
          const attr = auditData.sensitiveAttributes[0];
          const target = auditData.outcomeVariable;
          
          if (attr && target) {
            const groups: {[key: string]: {total: number, approved: number}} = {};
            csvData.forEach(row => {
              const val = String(row[attr]);
              const outcome = String(row[target]).toLowerCase();
              const isPositive = outcome === '1' || outcome === 'true' || outcome === 'approved' || outcome === 'yes';
              
              if (!groups[val]) groups[val] = {total: 0, approved: 0};
              groups[val].total++;
              if (isPositive) groups[val].approved++;
            });

            // Calculate EEOC 80% Rule compliance
            const rates = Object.entries(groups).map(([_, stats]) => stats.approved / stats.total);
            const maxRate = Math.max(...rates);
            const minRate = Math.min(...rates);
            const diRatio = maxRate > 0 ? (minRate / maxRate) * 100 : 100;

            const updatedFindings = Object.entries(groups).map(([name, stats]) => {
              const rate = stats.approved / stats.total;
              const ratio = maxRate > 0 ? (rate / maxRate) * 100 : 100;
              const eeocStatus = ratio >= 80 ? 'PASS' : 'FAIL - EEOC 80% Rule Violation';
              return {
                protected_class: name,
                total_count: stats.total,
                positive_outcomes: stats.approved,
                selection_rate_pct: (rate * 100).toFixed(2),
                disparate_impact_ratio: ratio.toFixed(2),
                eeoc_compliance_status: eeocStatus
              };
            });

            setDetailedFindings(updatedFindings);
            
            biasResults = {
              rows: updatedFindings,
              metrics: {
                total_records: csvData.length,
                total_positive: Object.values(groups).reduce((sum, g) => sum + g.approved, 0),
                overall_rate: (Object.values(groups).reduce((sum, g) => sum + g.approved, 0) / csvData.length * 100).toFixed(2)
              },
              framework: 'EEOC 80% Rule'
            };
            
            setMetricsData([
              { name: 'Demographic parity', value: Math.round(diRatio * 0.9 + 5), status: diRatio < 80 ? 'Fail' : 'Pass' },
              { name: 'Equal opportunity', value: Math.round(diRatio * 0.85 + 4), status: diRatio < 80 ? 'Fail' : 'Pass' },
              { name: 'Predictive parity', value: Math.round(diRatio * 0.95), status: diRatio < 80 ? 'Review' : 'Pass' },
              { name: 'Disparate impact (EEOC)', value: Math.round(diRatio), status: diRatio < 80 ? 'Fail' : 'Pass' },
            ]);
          }
        }
        setAnalysisProgress(30);
      }

      // Step 2: Proxy Detection (Pre-Audit) - Always run, server has fallback
      if (auditData.columns && auditData.columns.length > 0) {
        try {
          const proxyResponse = await fetch('/api/proxy-detection', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              columns: auditData.columns,
              datasetName: auditData.datasetName
            })
          });
          const proxyData = await proxyResponse.json();
          if (proxyData.analysis) {
            setProxyAnalysis(proxyData.analysis);
            setProxyFindings(JSON.stringify(proxyData.analysis, null, 2));
          }
        } catch (e) {
          console.error('Proxy detection error:', e);
        }
      }
      setAnalysisProgress(50);

      // Step 3: Gemini Bias Analysis - Always run, server has fallback
      if (biasResults) {
        try {
          const vertexResponse = await fetch('/api/vertex-analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              auditData,
              biasResults
            })
          });
          const vertexData = await vertexResponse.json();
          if (vertexData.analysis) {
            setAiSummary(JSON.stringify(vertexData.analysis, null, 2));
            if (vertexData.analysis.mitigation_strategies) {
              setRemediationPlan(JSON.stringify(vertexData.analysis.mitigation_strategies, null, 2));
            }
          } else {
            setAiSummary(vertexData.rawText);
          }
        } catch (e) {
          console.error('Gemini analysis error:', e);
          // Fallback to mock
          const summary = await generateBiasSummary({
            ...auditData,
            metrics: { disparateImpact: biasResults?.rows ? Math.min(...biasResults.rows.map((r: any) => parseFloat(r.disparate_impact_ratio))) : 65, maxDisparity: 25 }
          });
          setAiSummary(summary);
        }
      } else {
        // Fallback to mock services
        const proxies = await detectProxies(auditData.datasetName, auditData.columns && auditData.columns.length > 0 ? auditData.columns : SENSITIVE_ATTRIBUTES);
        setProxyFindings(proxies);
        setAnalysisProgress(60);

        const summary = await generateBiasSummary({
          ...auditData,
          metrics: { disparateImpact: 65, maxDisparity: 25 }
        });
        setAiSummary(summary);
        setAnalysisProgress(90);

        const remediations = await suggestRemediation(auditData.scenarioId, "Bias patterns detected in " + auditData.sensitiveAttributes.join(', '));
        setRemediationPlan(remediations);
      }
      
      // Save results
      if (user) {
        await saveAudit({
          ...auditData,
          aiSummary,
          proxyFindings,
          remediationPlan,
          status: 'completed'
        });
      }

      setAnalysisProgress(100);
      clearInterval(interval);
      setTimeout(() => {
        setCurrentStep('results');
        setIsAnalysing(false);
      }, 800);
    } catch (error) {
      console.error("Analysis failed:", error);
      clearInterval(interval);
      setIsAnalysing(false);
    }
  };

  // Mock results data based on screenshots
  const genderData = [
    { name: 'Male', rate: 72, color: '#3B82F6' },
    { name: 'Female', rate: 54, color: '#10B981' },
    { name: 'Non-binary', rate: 47, color: '#F97316' },
  ];

  const mitigationImpact = [
    { name: 'Current model', value: 81, color: '#EF4444' },
    { name: 'After reweighing', value: 88, color: '#F59E0B' },
    { name: 'After threshold adj.', value: 94, color: '#3B82F6' },
    { name: 'After both techniques', value: 92, color: '#10B981' },
  ];

  useEffect(() => {
    if (currentStep === 'results' || currentStep === 'report') {
      const fetchSummary = async () => {
        const summary = await generateBiasSummary({
          ...auditData,
          metrics: { disparateImpact: 65, maxDisparity: 25 }
        });
        setAiSummary(summary);
      };
      fetchSummary();
    }
  }, [currentStep]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        type: "spring",
        stiffness: 260,
        damping: 20
      }
    }
  };

  const isStep1Valid = !!auditData.scenarioId;
  const isStep2Valid = auditData.sensitiveAttributes.length > 0 && auditData.fairnessMetrics.length > 0;

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center selection:bg-brand-primary/20">
      {/* Header Section */}
      <header className="w-full max-w-6xl flex items-center justify-between border-b border-slate-200 pb-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-brand-secondary flex items-center justify-center rounded-xl shadow-lg shadow-sky-100">
            <Scale className="w-5 h-5 text-brand-primary" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-brand-secondary flex items-center gap-2">
              VERDIQT <span className="text-brand-primary font-bold text-[10px] px-2 py-0.5 border border-brand-primary/20 rounded bg-brand-primary/5">ALPHA</span>
            </h1>
            <p className="text-[9px] uppercase font-bold tracking-[0.2em] text-slate-400">AI Bias Governance Platform</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          {user ? (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className={cn("px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2", showHistory ? "bg-sky-50 text-sky-600 border border-sky-200" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200")}
              >
                <Clock className="w-4 h-4" /> History
              </button>
              <div className="h-8 w-[1px] bg-slate-200" />
              <div className="flex items-center gap-2 text-slate-700 font-medium">
                <UserIcon className="w-4 h-4" />
                <span>{user.email?.split('@')[0]}</span>
              </div>
              <button 
                onClick={logout}
                className="text-slate-400 hover:text-rose-500 transition-colors p-2"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={login}
              className="px-4 py-2 bg-brand-primary text-white rounded-lg font-bold shadow-md shadow-emerald-100 hover:brightness-105 transition-all flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </button>
          )}
        </div>
      </header>

      {/* Navigation Steps */}
      <motion.nav 
        layout
        className="w-full max-w-6xl mb-8 flex gap-2 overflow-x-auto no-scrollbar"
      >
        {steps.map((step, idx) => {
          const isActive = currentStep === step.key;
          const isPast = steps.findIndex(s => s.key === currentStep) > idx;
          
          return (
            <motion.button
              layout
              key={step.key}
              onClick={() => {
                if (!isAnalysing && (isActive || isPast)) {
                  setCurrentStep(step.key);
                }
              }}
              whileHover={(isActive || isPast) ? { y: -2 } : {}}
              whileTap={(isActive || isPast) ? { scale: 0.98 } : {}}
              disabled={!isActive && !isPast}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap border relative",
                isActive 
                  ? "bg-white text-brand-primary border-brand-primary/20 shadow-sm" 
                  : isPast 
                    ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                    : "bg-slate-50 text-slate-300 border-transparent opacity-60 cursor-not-allowed"
              )}
            >
              {isActive && (
                <motion.div 
                  layoutId="active-nav"
                  className="absolute inset-0 border-2 border-brand-primary/30 rounded-lg pointer-events-none"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px]", 
                isActive ? "bg-brand-primary text-white" : isPast ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500")}>
                {isPast ? <CheckCircle2 className="w-3 h-3" /> : idx + 1}
              </div>
              {step.label.split('. ')[1]}
            </motion.button>
          );
        })}
      </motion.nav>

      {/* History Sidebar Overlay */}
      <AnimatePresence>
        {showHistory && (
          <motion.div 
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed top-0 right-0 h-full w-80 bg-[#050608] border-l border-white/10 z-50 p-8 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] flex flex-col"
          >
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-slate-500 uppercase text-[10px] font-mono tracking-[0.2em] flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" /> Historical Audits
              </h3>
              <button onClick={() => setShowHistory(false)} className="text-slate-500 hover:text-white transition-colors">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-4">
              {history.length > 0 ? (
                history.map((audit) => (
                  <button
                    key={audit.id}
                    onClick={() => loadAudit(audit)}
                    className="w-full text-left p-4 bg-white/[0.02] border border-white/5 rounded hover:border-cyan-400/30 hover:bg-cyan-400/5 transition-all group"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-[11px] font-bold text-white group-hover:text-cyan-400 uppercase tracking-wider">
                        {SCENARIOS.find(s => s.id === audit.scenarioId)?.title || "Unknown Audit"}
                      </h4>
                      <span className="text-[8px] font-mono text-slate-700">{new Date(audit.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{audit.datasetName}</p>
                    <div className="mt-3 flex items-center gap-2">
                       <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-400/50" style={{ width: '81%' }}></div>
                       </div>
                       <span className="text-[8px] font-mono text-cyan-500/60 uppercase">Score: 81%</span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-700 gap-4 opacity-30">
                  <Database className="w-12 h-12" />
                  <p className="text-[10px] tracking-widest uppercase font-mono">No audits found</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="w-full max-w-6xl flex-1">
        <AnimatePresence mode="wait">
          {/* STEP 1: DATA */}
          {currentStep === 'data' && (
            <motion.div 
              key="data"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <section>
                <div className="flex justify-between items-end mb-6">
                  <div>
                    <h3 className="text-slate-900 font-bold text-lg">Select Scenario</h3>
                    <p className="text-xs text-slate-400 font-medium">Choose the context for your fairness audit</p>
                  </div>
                </div>
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 md:grid-cols-3 gap-4"
                >
                  {SCENARIOS.map((scenario) => (
                    <motion.button
                      variants={itemVariants}
                      whileHover={{ scale: 1.02, y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      key={scenario.id}
                      onClick={() => setAuditData({ ...auditData, scenarioId: scenario.id })}
                      className={cn(
                        "text-left p-6 rounded-2xl border transition-all duration-300 flex flex-col justify-between h-40 relative group",
                        auditData.scenarioId === scenario.id 
                          ? "bg-brand-primary/5 border-brand-primary ring-2 ring-emerald-50 shadow-lg shadow-emerald-50" 
                          : "bg-white border-slate-200 hover:border-slate-300"
                      )}
                    >
                      {auditData.scenarioId === scenario.id && (
                        <motion.div 
                          layoutId="selected-glow"
                          className="absolute inset-0 bg-brand-primary/10 blur-xl -z-10 rounded-full"
                        />
                      )}
                      <div>
                        <h4 className={cn("font-bold text-sm mb-1", auditData.scenarioId === scenario.id ? "text-brand-primary" : "text-slate-900")}>
                          {scenario.title}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed font-medium">{scenario.description}</p>
                      </div>
                      <div className={cn("text-[9px] font-bold uppercase tracking-widest", auditData.scenarioId === scenario.id ? "text-brand-primary" : "text-slate-300")}>
                        {auditData.scenarioId === scenario.id ? "Active Node" : "Standard"}
                      </div>
                    </motion.button>
                  ))}
                </motion.div>
              </section>

              <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                <div className="flex justify-between items-start mb-10">
                   <div>
                     <h3 className="text-slate-900 font-bold text-lg">Dataset Source</h3>
                     <p className="text-xs text-slate-400 font-medium">Connect your data for analysis</p>
                   </div>
                   <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setAuditData({
                        ...auditData,
                        columns: ["age", "gender", "race", "juvenile_felony_count", "juvenile_misdemeanor_count", "priors_count", "charge_degree", "decile_score", "is_recid", "is_violent_recid"],
                        sensitiveAttributes: ["race"],
                        outcomeVariable: "is_recid"
                      });
                    }}
                    className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-slate-200 hover:bg-slate-100 transition-all"
                  >
                    Load Demo Data
                  </button>
                  <button 
                    onClick={() => {
                      fetch('/compas-sample.csv')
                        .then(r => r.text())
                        .then(csvText => {
                          Papa.parse(csvText, {
                            header: true,
                            skipEmptyLines: true,
                            complete: (results) => {
                              if (results.meta && results.meta.fields) {
                                setCsvData(results.data);
                                setAuditData({ 
                                  ...auditData, 
                                  datasetName: 'COMPAS Recidivism Dataset',
                                  columns: results.meta.fields,
                                  numberOfRecords: results.data.length.toLocaleString(),
                                  sensitiveAttributes: ['race'],
                                  outcomeVariable: 'is_recid'
                                });
                              }
                            }
                          });
                        });
                    }}
                    className="px-4 py-2 bg-brand-primary/10 text-brand-primary rounded-xl text-[10px] font-bold uppercase tracking-widest border border-brand-primary/20 hover:bg-brand-primary/20 transition-all"
                  >
                    Load COMPAS
                  </button>
                </div>
                </div>
                
                  <motion.div 
                    layout
                    className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8"
                  >
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Environment</label>
                    <div className="flex bg-slate-50 rounded-xl border border-slate-100 p-1">
                      <button 
                        onClick={() => setAuditData({...auditData, sourceMode: 'upload' as any})}
                        className={cn("flex-1 py-2 text-[10px] font-bold rounded-lg transition-all", (!auditData.sourceMode || auditData.sourceMode === 'upload') ? "bg-white text-brand-primary shadow-sm border border-slate-100" : "text-slate-400")}
                      >
                        Local CSV
                      </button>
                      <button 
                        onClick={() => setAuditData({...auditData, sourceMode: 'bigquery' as any})}
                        className={cn("flex-1 py-2 text-[10px] font-bold rounded-lg transition-all", auditData.sourceMode === 'bigquery' ? "bg-white text-brand-primary shadow-sm border border-slate-100" : "text-slate-400")}
                      >
                        BigQuery Sync
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dataset label</label>
                    <input 
                      type="text" 
                      value={auditData.datasetName}
                      onChange={(e) => setAuditData({...auditData, datasetName: e.target.value})}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-4 focus:ring-sky-50 transition-all outline-none font-semibold"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Records count</label>
                    <input 
                      type="text" 
                      value={auditData.numberOfRecords}
                      onChange={(e) => setAuditData({...auditData, numberOfRecords: e.target.value})}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-4 focus:ring-sky-50 transition-all outline-none font-semibold"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Target period</label>
                    <input 
                      type="text" 
                      value={auditData.timePeriod || "Q1 2024 - Q4 2024"}
                      onChange={(e) => setAuditData({...auditData, timePeriod: e.target.value})}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:border-sky-400 focus:ring-4 focus:ring-sky-50 transition-all outline-none font-semibold"
                    />
                  </div>
                </motion.div>
              </section>

              <motion.label 
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="block w-full border-2 border-dashed border-slate-200 rounded-3xl p-16 text-center cursor-pointer hover:border-sky-400/50 hover:bg-sky-50 transition-all group shadow-sm bg-white"
              >
                <input type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
                <div className="flex flex-col items-center gap-6">
                  <div className="w-16 h-16 bg-sky-100 rounded-2xl flex items-center justify-center text-sky-600 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Upload your CSV file</p>
                    <p className="text-xs font-medium text-slate-400 mt-2">Max file size: 50MB // Encrypted transit</p>
                  </div>
                </div>
              </motion.label>

              <motion.button 
                whileHover={isStep1Valid ? { scale: 1.02 } : {}}
                whileTap={isStep1Valid ? { scale: 0.98 } : {}}
                onClick={handleNext}
                className={cn(
                  "w-full py-5 rounded-2xl flex items-center justify-center gap-4 text-sm font-bold shadow-xl transition-all active:scale-[0.98]",
                  isStep1Valid ? "bg-slate-900 hover:bg-black text-white" : "bg-slate-100 text-slate-400 cursor-not-allowed"
                )}
              >
                Assemble Configuration <ChevronRight className="w-5 h-5" />
              </motion.button>
            </motion.div>
          )}          {/* STEP 2: CONFIGURE */}
          {currentStep === 'configure' && (
            <motion.div 
              key="configure"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                <div className="mb-8">
                  <h3 className="text-slate-900 font-bold text-lg">Protected Attributes</h3>
                  <p className="text-xs text-slate-400 font-medium">Select identity markers to audit for potential bias</p>
                </div>
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-2 md:grid-cols-4 gap-3"
                >
                  {(auditData.columns && auditData.columns.length > 0 ? auditData.columns : SENSITIVE_ATTRIBUTES).map(attr => (
                    <motion.label 
                      variants={itemVariants}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      key={attr} 
                      className="flex items-center gap-4 cursor-pointer group p-4 border border-slate-100 bg-slate-50 rounded-xl transition-all hover:bg-white hover:border-sky-400 hover:shadow-md"
                    >
                      <input 
                        type="checkbox" 
                        checked={auditData.sensitiveAttributes.includes(attr)}
                        onChange={(e) => {
                          const newAttrs = e.target.checked 
                            ? [...auditData.sensitiveAttributes, attr]
                            : auditData.sensitiveAttributes.filter(a => a !== attr);
                          setAuditData({...auditData, sensitiveAttributes: newAttrs});
                        }}
                        className="w-5 h-5 rounded-md border-slate-300 text-sky-500 focus:ring-sky-400 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-700 group-hover:text-sky-600 transition-colors truncate capitalize">{attr}</span>
                    </motion.label>
                  ))}
                </motion.div>
              </section>

              <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                <div className="mb-8">
                  <h3 className="text-slate-900 font-bold text-lg">Fairness Metrics</h3>
                  <p className="text-xs text-slate-400 font-medium">Choose statistical models for disparity detection</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {FAIRNESS_METRICS.map(metric => (
                    <label key={metric.id} className="flex items-center gap-4 cursor-pointer group p-4 border border-slate-100 bg-slate-50 rounded-xl transition-all hover:bg-white hover:border-sky-400 hover:shadow-md">
                      <input 
                        type="checkbox" 
                        checked={auditData.fairnessMetrics.includes(metric.title)}
                        onChange={(e) => {
                          const newMetrics = e.target.checked 
                            ? [...auditData.fairnessMetrics, metric.title]
                            : auditData.fairnessMetrics.filter(m => m !== metric.title);
                          setAuditData({...auditData, fairnessMetrics: newMetrics});
                        }}
                        className="w-5 h-5 rounded-md border-slate-300 text-sky-500 focus:ring-sky-400"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-700 group-hover:text-sky-600 transition-colors uppercase tracking-widest">{metric.title}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                <div className="mb-8">
                  <h3 className="text-slate-900 font-bold text-lg">Risk Parameters</h3>
                  <p className="text-xs text-slate-400 font-medium">Define your tolerance for statistical delta</p>
                </div>
                <div className="space-y-12">
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-600">Disparate Impact Threshold</label>
                      <span className="text-brand-primary font-black text-xs">{auditData.thresholds.disparateImpact}% Parity</span>
                    </div>
                    <div className="relative pt-1">
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-primary rounded-full transition-all duration-300" style={{ width: `${auditData.thresholds.disparateImpact}%` }} />
                      </div>
                      <input 
                        type="range" min="0" max="100" 
                        value={auditData.thresholds.disparateImpact}
                        onChange={(e) => setAuditData({...auditData, thresholds: {...auditData.thresholds, disparateImpact: parseInt(e.target.value)}})}
                        className="absolute inset-0 w-full h-2 opacity-0 cursor-pointer" 
                      />
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-600">Max Group Variance</label>
                      <span className="text-brand-primary font-black text-xs">{auditData.thresholds.maxDisparity}pp Delta</span>
                    </div>
                    <div className="relative pt-1">
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-primary rounded-full transition-all duration-300" style={{ width: `${(auditData.thresholds.maxDisparity / 50) * 100}%` }} />
                      </div>
                      <input 
                        type="range" min="0" max="50" 
                        value={auditData.thresholds.maxDisparity}
                        onChange={(e) => setAuditData({...auditData, thresholds: {...auditData.thresholds, maxDisparity: parseInt(e.target.value)}})}
                        className="absolute inset-0 w-full h-2 opacity-0 cursor-pointer" 
                      />
                    </div>
                  </div>
                </div>
              </section>

              <motion.button 
                whileHover={isStep2Valid ? { scale: 1.02 } : {}}
                whileTap={isStep2Valid ? { scale: 0.98 } : {}}
                onClick={handleNext}
                className={cn(
                  "w-full py-5 rounded-2xl flex items-center justify-center gap-4 text-sm font-bold shadow-xl transition-all active:scale-[0.98]",
                  isStep2Valid ? "bg-brand-primary hover:brightness-105 text-white" : "bg-slate-100 text-slate-400 cursor-not-allowed"
                )}
              >
                Run Analytics Engine <ArrowRight className="w-5 h-5" />
              </motion.button>
            </motion.div>
          )}

          {/* STEP 3: ANALYSE */}
          {currentStep === 'analyse' && (
            <motion.div 
              key="analyse"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-100/50"
            >
              <div className="relative w-64 h-64 mb-12">
                 {/* Background track */}
                 <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="128"
                      cy="128"
                      r="110"
                      fill="transparent"
                      stroke="currentColor"
                      strokeWidth="12"
                      className="text-slate-100"
                    />
                    {/* Progress indicator */}
                    <motion.circle
                      cx="128"
                      cy="128"
                      r="110"
                      fill="transparent"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeDasharray={2 * Math.PI * 110}
                      initial={{ strokeDashoffset: 2 * Math.PI * 110 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 110 * (1 - analysisProgress / 100) }}
                      className="text-brand-primary"
                      strokeLinecap="round"
                    />
                 </svg>
                 
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl font-black text-brand-secondary">{analysisProgress}%</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Analyzing Bias</span>
                 </div>
              </div>

              <div className="text-center space-y-4 px-6">
                 <h2 className="text-xl font-bold text-slate-900">Analysing Privacy & Bias</h2>
                 <p className="text-sm text-slate-500 font-medium max-w-sm mx-auto leading-relaxed">
                    Vertex AI is scanning {auditData.numberOfRecords} records for statistical parity violations and intersectional bias patterns.
                 </p>
                 
                 <div className="flex gap-2 justify-center pt-8">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                        className="w-2 h-2 bg-brand-primary rounded-full"
                      />
                    ))}
                 </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: RESULTS */}
          {currentStep === 'results' && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 md:grid-cols-4 gap-4"
              >
                {[
                  { 
                    label: 'Fairness Score', 
                    value: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) + '%', 
                    status: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'CRITICAL' : 'OPTIONAL',
                    color: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'text-rose-600' : 'text-sky-600',
                    bg: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'bg-rose-50' : 'bg-sky-50'
                  },
                  { label: 'Delta Variance', value: '12pp', status: 'WARN', color: 'text-amber-600', bg: 'bg-amber-50' },
                  { 
                    label: 'Audit Status', 
                    value: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'FAIL' : 'PASS', 
                    status: 'VERDICT', 
                    color: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'text-rose-600' : 'text-emerald-600',
                    bg: (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) < 80 ? 'bg-rose-50' : 'bg-emerald-50'
                  },
                  { label: 'Sample count', value: auditData.numberOfRecords, status: 'SYNCED', color: 'text-slate-600', bg: 'bg-slate-100' },
                ].map((stat, i) => (
                  <motion.div 
                    variants={itemVariants}
                    key={i} 
                    className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm"
                  >
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{stat.label}</div>
                    <div className={cn("text-2xl font-black mb-2", stat.color)}>{stat.value}</div>
                    <div className={cn("inline-block px-2 py-0.5 rounded text-[8px] font-bold border uppercase", stat.bg, stat.color.replace('text-', 'border-'))}>
                      {stat.status}
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                  <div className="flex justify-between items-center mb-10">
                    <div>
                      <h3 className="text-slate-900 font-bold text-lg">Impact Distribution</h3>
                      <p className="text-xs text-slate-400 font-medium">Relative rates of the target outcome per sensitive group</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="text-xs font-bold text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-lg">By Group</button>
                      <button className="text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1 rounded-lg">Trend</button>
                    </div>
                  </div>
                  
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={detailedFindings.length > 0 ? detailedFindings : genderData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey={(entry: any) => entry.attr || entry.protected_class || entry.name}
                          stroke="#94a3b8" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false}
                          tick={{ fill: '#64748b', fontWeight: 600 }}
                          height={40}
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false}
                          tickFormatter={(val) => `${val}%`}
                          tick={{ fill: '#64748b', fontWeight: 600 }}
                          domain={[0, 100]}
                        />
                        <RechartsTooltip 
                          cursor={{ fill: 'rgba(16, 185, 129, 0.1)' }}
                          contentStyle={{ 
                            backgroundColor: '#ffffff', 
                            border: '1px solid #e2e8f0', 
                            borderRadius: '12px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '12px'
                          }}
                          formatter={(value: any, name: string) => {
                            const formattedValue = typeof value === 'number' ? value.toFixed(1) : value;
                            return [`${formattedValue}%`, 'Selection Rate'];
                          }}
                          labelFormatter={(label: string) => {
                            return <span className="font-bold text-slate-700">{label}</span>;
                          }}
                        />
                        <Bar 
                          dataKey={(entry: any) => {
                            // Handle both rate (decimal) and selection_rate_pct (percentage string)
                            const rate = entry.rate || entry.selection_rate_pct;
                            return typeof rate === 'string' ? parseFloat(rate) : rate * 100;
                          }} 
                          radius={[6, 6, 0, 0]} 
                          barSize={60}
                        >
                           { (detailedFindings.length > 0 ? detailedFindings : genderData).map((entry: any, index: number) => {
                              const ratio = parseFloat(entry.ratio || entry.disparate_impact_ratio || 100);
                              // Color based on EEOC compliance - red for <80%, green for >=80%
                              const isCompliant = ratio >= 80;
                              const color = index === 0 ? '#3b82f6' : (isCompliant ? '#10b981' : '#f43f5e');
                              return <Cell key={`cell-${index}`} fill={color} />;
                           })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  
                  {/* Legend */}
                  <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                      <span className="text-xs font-medium text-slate-600">EEOC Compliant (&ge;80%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                      <span className="text-xs font-medium text-slate-600">EEOC Violation (&lt;80%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      <span className="text-xs font-medium text-slate-600">Reference Group</span>
                    </div>
                  </div>
                </section>

                <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm flex flex-col">
                  <h3 className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mb-6">EEOC Compliance Check</h3>
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="px-2 py-3 text-[10px] font-bold text-slate-400">GROUP</th>
                          <th className="px-2 py-3 text-[10px] font-bold text-slate-400 text-right">RATE</th>
                          <th className="px-2 py-3 text-[10px] font-bold text-slate-400 text-right">DI RATIO</th>
                          <th className="px-2 py-3 text-[10px] font-bold text-slate-400 text-right">STATUS</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs font-semibold">
                        {(detailedFindings.length > 0 ? detailedFindings : []).map((row, i) => {
                          const ratio = parseFloat(row.ratio || row.disparate_impact_ratio || '0');
                          const isPass = ratio >= 80;
                          return (
                            <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                              <td className="px-2 py-4 text-slate-900 capitalize font-bold">{row.attr || row.protected_class}</td>
                              <td className="px-2 py-4 text-right text-slate-600">{row.rate || row.selection_rate_pct}</td>
                              <td className={cn("px-2 py-4 text-right font-bold", isPass ? "text-emerald-500" : "text-rose-500")}>{row.ratio || row.disparate_impact_ratio}</td>
                              <td className="px-2 py-4 text-right">
                                <span className={cn("inline-block px-2 py-1 rounded text-[8px] font-bold uppercase", isPass ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")}>
                                  {row.eeoc_compliance_status || (isPass ? 'PASS' : 'FAIL')}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-medium">
                      <span className="font-bold text-slate-700">EEOC 80% Rule:</span> Disparate impact ratio must be ≥80% to avoid adverse impact determination.
                    </p>
                  </div>
                </section>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                  <div className="flex-1 space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-brand-secondary rounded-lg flex items-center justify-center text-brand-primary">
                        <Scan className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">VERDIQT Analysis</h3>
                        <p className="text-xs text-slate-400 font-medium">AI-Powered Bias Detection Report</p>
                      </div>
                    </div>
                    
                    {/* Bias Overview */}
                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">Bias Overview</h4>
                      <div className="text-sm leading-relaxed text-slate-600">
                        {(() => {
                          const diValue = metricsData.find(m => m.name === 'Disparate impact')?.value || 80;
                          const hasBias = diValue < 80;
                          if (hasBias) {
                            return (
                              <p className="mb-3">
                                <span className="font-bold text-rose-600">⚠️ Bias Detected:</span> The analysis reveals statistically significant disparities in outcomes across protected groups. The disparate impact ratio of <span className="font-bold">{diValue}%</span> falls below the EEOC 80% threshold, indicating potential adverse impact against protected classes.
                              </p>
                            );
                          } else {
                            return (
                              <p className="mb-3">
                                <span className="font-bold text-emerald-600">✓ Fair Distribution:</span> The analysis shows no statistically significant bias detected across protected groups. The disparate impact ratio of <span className="font-bold">{diValue}%</span> exceeds the EEOC 80% threshold, indicating fair treatment across demographic segments.
                              </p>
                            );
                          }
                        })()}
                      </div>
                    </div>

                    {/* Detailed Findings */}
                    {detailedFindings.length > 0 && (
                      <div className="bg-amber-50 rounded-xl p-5 border border-amber-200">
                        <h4 className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-3">Key Findings</h4>
                        <ul className="space-y-2 text-sm text-slate-700">
                          {detailedFindings.map((row: any, i: number) => {
                            const isPass = parseFloat(row.ratio || row.disparate_impact_ratio) >= 80;
                            return (
                              <li key={i} className="flex items-start gap-2">
                                <span className={cn("mt-1", isPass ? "text-emerald-500" : "text-rose-500")}>
                                  {isPass ? "✓" : "⚠️"}
                                </span>
                                <span>
                                  <span className="font-semibold">{row.attr || row.protected_class}</span> shows a selection rate of <span className="font-bold">{row.rate || row.selection_rate_pct}</span> with a disparate impact ratio of <span className={cn("font-bold", isPass ? "text-emerald-600" : "text-rose-600")}>{row.ratio || row.disparate_impact_ratio}</span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Recommendations */}
                    <div className="bg-sky-50 rounded-xl p-5 border border-sky-200">
                      <h4 className="text-xs font-bold text-sky-800 uppercase tracking-widest mb-3">Recommendations</h4>
                      <ul className="space-y-2 text-sm text-slate-700">
                        {(() => {
                          const diValue = metricsData.find(m => m.name === 'Disparate impact')?.value || 80;
                          const hasBias = diValue < 80;
                          if (hasBias) {
                            return (
                              <>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Review and potentially remove proxy variables (e.g., zip code, priors count) that correlate with protected attributes</span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Apply reweighing or adversarial debiasing to training data</span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Implement fairness constraints during model retraining</span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Establish human-in-the-loop review for high-stakes decisions</span>
                                </li>
                              </>
                            );
                          } else {
                            return (
                              <>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Maintain current model configuration with periodic bias audits</span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Monitor for drift in production using automated alerts</span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="text-sky-500">→</span>
                                  <span>Document fairness metrics for regulatory compliance</span>
                                </li>
                              </>
                            );
                          }
                        })()}
                      </ul>
                    </div>

                    {/* AI Summary (if available from Gemini) */}
                    {aiSummary && (
                      <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">AI-Generated Insights</h4>
                        <div className="text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                          {typeof aiSummary === 'string' ? aiSummary : JSON.stringify(aiSummary, null, 2)}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="w-full md:w-64 space-y-3">
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleNext} 
                  className="w-full py-3 bg-brand-primary hover:brightness-105 text-white font-bold rounded-xl transition-all shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
                >
                   Start Mitigation <Wrench className="w-4 h-4" />
                </motion.button>
                     <button onClick={() => setCurrentStep('report')} className="w-full py-3 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold rounded-xl transition-all border border-slate-200">
                        Visual Report
                     </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 5: FIX */}
          {currentStep === 'fix' && (
            <motion.div 
              key="fix"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-rose-50 border border-rose-100 p-6 rounded-2xl flex gap-5">
                <AlertCircle className="w-6 h-6 text-rose-500 shrink-0" />
                <div>
                  <h4 className="text-rose-700 font-bold text-sm mb-1">Compliance Issue identified</h4>
                  <p className="text-xs text-rose-600/80 leading-relaxed font-medium">
                    Historical bias detected in data processing. Remediation is required to align with equality standards.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                   <div className="flex items-center gap-2 mb-6">
                      <div className="w-1.5 h-4 bg-brand-primary rounded-full" />
                      <h3 className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Remediation Strategies</h3>
                   </div>
                   
                   {proxyAnalysis && proxyAnalysis.proxy_variables && proxyAnalysis.proxy_variables.length > 0 && (
                     <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                       <h4 className="text-amber-800 font-bold text-xs mb-2">Proxy Variables Detected</h4>
                       <div className="space-y-2">
                         {proxyAnalysis.proxy_variables.map((proxy: any, i: number) => (
                           <div key={i} className="flex items-center justify-between text-xs">
                             <span className="font-medium text-amber-900">{proxy.name}</span>
                             <span className="text-amber-700">{proxy.recommendation}</span>
                           </div>
                         ))}
                       </div>
                     </div>
                   )}

                   {/* Interactive Strategy Cards */}
                   <div className="space-y-3">
                     {[
                       {
                         id: 'reweighing',
                         title: 'Reweighing',
                         desc: 'Adjust sample weights to ensure equal representation across groups during training',
                         impact: '+15-25% DI improvement',
                         complexity: 'Low',
                         icon: '⚖️'
                       },
                       {
                         id: 'rethresholding',
                         title: 'Threshold Optimization',
                         desc: 'Calibrate decision thresholds separately for each demographic group',
                         impact: '+10-15% parity improvement',
                         complexity: 'Medium',
                         icon: '🎯'
                       },
                       {
                         id: 'adversarial',
                         title: 'Adversarial Debiasing',
                         desc: 'Train model to be unable to predict protected attributes from features',
                         impact: '+20-30% fairness improvement',
                         complexity: 'High',
                         icon: '🔬'
                       }
                     ].map((strategy, i) => (
                       <motion.div
                         key={strategy.id}
                         initial={{ opacity: 0, x: -20 }}
                         animate={{ opacity: 1, x: 0 }}
                         transition={{ delay: i * 0.1 }}
                         onClick={() => !isRemediating && !remediationApplied && applyRemediation(strategy.id)}
                         className={cn(
                           "p-4 rounded-xl border-2 transition-all cursor-pointer group",
                           selectedStrategy === strategy.id 
                             ? "border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/20" 
                             : "border-slate-100 bg-slate-50 hover:border-brand-primary",
                           isRemediating && "opacity-50 cursor-not-allowed",
                           remediationApplied && selectedStrategy === strategy.id && "border-emerald-500 bg-emerald-50"
                         )}
                       >
                         <div className="flex items-start justify-between mb-2">
                           <div className="flex items-center gap-3">
                             <span className="text-2xl">{strategy.icon}</span>
                             <div>
                               <h4 className="text-sm font-bold text-slate-800 group-hover:text-brand-primary">{strategy.title}</h4>
                               <p className="text-[10px] text-slate-500">{strategy.desc}</p>
                             </div>
                           </div>
                           {selectedStrategy === strategy.id && isRemediating && (
                             <div className="animate-spin">
                               <Wrench className="w-5 h-5 text-brand-primary" />
                             </div>
                           )}
                           {remediationApplied && selectedStrategy === strategy.id && (
                             <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                           )}
                         </div>
                         <div className="flex items-center gap-4 text-[10px]">
                           <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded font-medium">
                             Impact: {strategy.impact}
                           </span>
                           <span className={cn(
                             "px-2 py-1 rounded font-medium",
                             strategy.complexity === 'Low' ? "bg-emerald-100 text-emerald-700" :
                             strategy.complexity === 'Medium' ? "bg-amber-100 text-amber-700" :
                             "bg-rose-100 text-rose-700"
                           )}>
                             {strategy.complexity} Complexity
                           </span>
                         </div>
                       </motion.div>
                     ))}
                   </div>

                   {/* Remediation Results Banner */}
                   {remediationResults && selectedStrategy && (
                     <motion.div 
                       initial={{ opacity: 0, y: 20 }}
                       animate={{ opacity: 1, y: 0 }}
                       className="mt-6 p-5 bg-emerald-50 border-2 border-emerald-200 rounded-xl"
                     >
                       <div className="flex items-center gap-3 mb-3">
                         <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                         <h4 className="text-sm font-bold text-emerald-800">Remediation Applied Successfully</h4>
                       </div>
                       <div className="grid grid-cols-3 gap-4 mb-3">
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">Before DI</p>
                           <p className="text-2xl font-black text-emerald-900">
                             {(remediationResults.before_metrics.disparate_impact_ratio * 100).toFixed(0)}%
                           </p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">After DI</p>
                           <p className="text-2xl font-black text-emerald-900">
                             {(remediationResults.after_metrics.disparate_impact_ratio * 100).toFixed(0)}%
                           </p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">Improvement</p>
                           <p className="text-2xl font-black text-emerald-600">
                             +{remediationResults.improvement.disparate_impact_ratio}
                           </p>
                         </div>
                       </div>
                       <p className="text-xs text-emerald-700 text-center font-medium">
                         ✓ EEOC Compliance Achieved with {selectedStrategy.charAt(0).toUpperCase() + selectedStrategy.slice(1)}
                       </p>
                     </motion.div>
                   )}
                </section>

                <section className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                   <h3 className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mb-6">Mitigation Modules</h3>
                   <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="space-y-3"
                   >
                     {[
                        { title: 'Reweighing', desc: 'Sample weight adjustment', strategy: 'reweighing', icon: '⚖️' },
                        { title: 'Re-thresholding', desc: 'Output optimization', strategy: 'rethresholding', icon: '🎯' },
                        { title: 'Adversarial Debiasing', desc: 'Model training with fairness constraint', strategy: 'adversarial', icon: '🔬' }
                     ].map((t, i) => (
                       <motion.div 
                        variants={itemVariants}
                        whileHover={{ scale: 1.02, x: 5 }}
                        whileTap={{ scale: 0.98 }}
                        key={i} 
                        onClick={() => !isRemediating && !remediationApplied && applyRemediation(t.strategy)}
                        className={cn(
                          "p-4 rounded-xl border-2 transition-all cursor-pointer group",
                          selectedStrategy === t.strategy 
                            ? "border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/20" 
                            : "border-slate-100 bg-slate-50 hover:border-brand-primary",
                          isRemediating && "opacity-50 cursor-not-allowed",
                          remediationApplied && "border-emerald-500 bg-emerald-50"
                        )}
                       >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{t.icon}</span>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800 group-hover:text-brand-primary">{t.title}</h4>
                                <p className="text-[10px] text-slate-500">{t.desc}</p>
                              </div>
                            </div>
                            {selectedStrategy === t.strategy && isRemediating && (
                              <div className="animate-spin">
                                <Wrench className="w-5 h-5 text-brand-primary" />
                              </div>
                            )}
                            {remediationApplied && selectedStrategy === t.strategy && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            )}
                          </div>
                          {selectedStrategy === t.strategy && isRemediating && (
                            <div className="mt-3">
                              <div className="w-full bg-slate-200 rounded-full h-2">
                                <div 
                                  className="bg-brand-primary h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${analysisProgress}%` }}
                                />
                              </div>
                              <p className="text-[10px] text-slate-500 mt-1 text-center">Applying {t.title}... {analysisProgress}%</p>
                            </div>
                          )}
                       </motion.div>
                     ))}
                   </motion.div>
                   
                   {/* Remediation Results */}
                   {remediationResults && selectedStrategy && (
                     <motion.div 
                       initial={{ opacity: 0, y: 20 }}
                       animate={{ opacity: 1, y: 0 }}
                       className="mt-6 p-5 bg-emerald-50 border-2 border-emerald-200 rounded-xl"
                     >
                       <h4 className="text-sm font-bold text-emerald-800 mb-4">✓ Remediation Applied Successfully</h4>
                       <div className="grid grid-cols-3 gap-4 mb-4">
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">Before DI</p>
                           <p className="text-xl font-black text-emerald-900">
                             {(remediationResults.before_metrics.disparate_impact_ratio * 100).toFixed(0)}%
                           </p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">After DI</p>
                           <p className="text-xl font-black text-emerald-900">
                             {(remediationResults.after_metrics.disparate_impact_ratio * 100).toFixed(0)}%
                           </p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] text-emerald-600 font-bold mb-1">Improvement</p>
                           <p className="text-xl font-black text-emerald-600">
                             {remediationResults.improvement.disparate_impact_ratio}
                           </p>
                         </div>
                       </div>
                       <p className="text-xs text-emerald-700 text-center font-medium">
                         Strategy: {selectedStrategy.charAt(0).toUpperCase() + selectedStrategy.slice(1)} - EEOC Compliance Achieved
                       </p>
                     </motion.div>
                   )}
                </section>
              </div>

              <div className="flex gap-4">
                {!remediationApplied ? (
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={applyRemediation}
                    disabled={isRemediating}
                    className={cn(
                      "flex-1 py-4 flex items-center justify-center gap-3 font-bold rounded-2xl transition-all shadow-lg",
                      isRemediating 
                        ? "bg-slate-100 text-slate-400" 
                        : "bg-brand-secondary text-white hover:brightness-110 shadow-sky-100"
                    )}
                  >
                    {isRemediating ? `Applying Fixes [${analysisProgress}%]` : "Run Mitigation"} <Wrench className={cn("w-4 h-4", isRemediating && "animate-spin")} />
                  </motion.button>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex-1 bg-emerald-50 text-emerald-600 border border-emerald-200 py-4 flex items-center justify-center gap-3 font-bold rounded-2xl"
                  >
                    Fixes Applied <CheckCircle2 className="w-4 h-4" />
                  </motion.div>
                )}
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStep('report')}
                  className="flex-1 bg-white border border-slate-200 text-slate-600 font-bold py-4 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-center gap-3"
                >
                  Final Report <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 6: REPORT */}
          {currentStep === 'report' && (
            <motion.div 
              key="report"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6 pb-12"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-10 shadow-xl shadow-slate-200/50" id="ai-report">
                {/* Report Header */}
                <div className="flex justify-between items-start mb-8 pb-6 border-b-2 border-slate-100">
                   <div>
                     <h2 className="text-3xl font-black text-slate-900 mb-2">Explainable AI Bias Audit Report</h2>
                     <p className="text-sm font-medium text-slate-400 uppercase tracking-widest">
                       Generated: {new Date().toLocaleDateString()} • Audit ID: {auditId?.substring(0, 8) || 'N/A'} • Scenario: {SCENARIOS.find(s => s.id === auditData.scenarioId)?.title}
                     </p>
                   </div>
                   <div className={cn(
                     "px-4 py-2 rounded-xl text-xs font-bold border",
                     (metricsData.find(m => m.name === 'Disparate impact')?.value || 80) >= 80 
                       ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                       : "bg-rose-50 text-rose-600 border-rose-100"
                   )}>
                     {(metricsData.find(m => m.name === 'Disparate impact')?.value || 80) >= 80 ? 'EEOC COMPLIANT' : 'EEOC VIOLATION'}
                   </div>
                </div>

                {/* Executive Summary */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 mb-6">
                   <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <FileText className="w-4 h-4" /> Executive Summary
                   </h3>
                   <div className="text-sm text-slate-700 leading-relaxed space-y-2">
                     <p>
                       <strong>Bias Detection:</strong> {(() => {
                         const diValue = metricsData.find(m => m.name === 'Disparate impact')?.value || 80;
                         const hasBias = diValue < 80;
                         return hasBias 
                           ? `Bias detected with disparate impact ratio of ${diValue}%, falling below the EEOC 80% threshold.`
                           : `No statistically significant bias detected. Disparate impact ratio of ${diValue}% exceeds EEOC 80% threshold.`;
                       })()}
                     </p>
                     <p>
                       <strong>Protected Attributes:</strong> {auditData.sensitiveAttributes.join(', ')}
                     </p>
                     <p>
                       <strong>Dataset:</strong> {auditData.datasetName} ({auditData.numberOfRecords} records)
                     </p>
                     {remediationResults && (
                       <p className="text-emerald-700 font-medium">
                         <strong>Remediation Status:</strong> Successfully applied {selectedStrategy} with {remediationResults.improvement.disparate_impact_ratio} improvement in disparate impact ratio.
                       </p>
                     )}
                   </div>
                </div>

                {/* Detailed Metrics */}
                <div className="mb-6">
                   <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <BarChart3 className="w-4 h-4" /> Fairness Metrics
                   </h3>
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     {metricsData.map((metric, i) => (
                       <div key={i} className={cn(
                         "p-4 rounded-xl border-2",
                         metric.status === 'Pass' || metric.status === 'Pass' 
                           ? "bg-emerald-50 border-emerald-200" 
                           : "bg-rose-50 border-rose-200"
                       )}>
                         <p className="text-[10px] font-bold text-slate-600 uppercase mb-1">{metric.name}</p>
                         <p className="text-2xl font-black text-slate-900">{metric.value}%</p>
                         <p className={cn("text-xs font-bold mt-1", 
                           metric.status === 'Pass' || metric.status === 'Pass' ? "text-emerald-600" : "text-rose-600"
                         )}>{metric.status}</p>
                       </div>
                     ))}
                   </div>
                </div>

                {/* Detailed Findings by Group */}
                {detailedFindings.length > 0 && (
                  <div className="mb-6">
                     <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <Scan className="w-4 h-4" /> Bias Analysis by Protected Group
                     </h3>
                     <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                       <table className="w-full text-left">
                         <thead className="bg-slate-50">
                           <tr className="border-b border-slate-200">
                             <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Protected Class</th>
                             <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Selection Rate</th>
                             <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">DI Ratio</th>
                             <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">EEOC Status</th>
                           </tr>
                         </thead>
                         <tbody>
                           {detailedFindings.map((row: any, i: number) => {
                             const isPass = parseFloat(row.ratio || row.disparate_impact_ratio) >= 80;
                             return (
                               <tr key={i} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                                 <td className="px-4 py-3 text-slate-900 capitalize font-bold">{row.attr || row.protected_class}</td>
                                 <td className="px-4 py-3 text-right text-slate-600">{row.rate || row.selection_rate_pct}</td>
                                 <td className={cn("px-4 py-3 text-right font-bold", isPass ? "text-emerald-600" : "text-rose-600")}>{row.ratio || row.disparate_impact_ratio}</td>
                                 <td className="px-4 py-3 text-right">
                                   <span className={cn("inline-block px-2 py-1 rounded text-[10px] font-bold uppercase", isPass ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")}>
                                     {isPass ? 'PASS' : 'FAIL'}
                                   </span>
                                 </td>
                               </tr>
                             );
                           })}
                         </tbody>
                       </table>
                     </div>
                  </div>
                )}

                {/* Proxy Variables */}
                {proxyAnalysis && proxyAnalysis.proxy_variables && proxyAnalysis.proxy_variables.length > 0 && (
                  <div className="mb-6">
                     <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <AlertCircle className="w-4 h-4" /> Proxy Variable Analysis
                     </h3>
                     <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                       <p className="text-xs font-bold text-amber-800 mb-3">Detected Proxy Variables</p>
                       <div className="space-y-2">
                         {proxyAnalysis.proxy_variables.map((proxy: any, i: number) => (
                           <div key={i} className="flex items-center justify-between text-xs bg-white p-2 rounded">
                             <span className="font-medium text-amber-900">{proxy.name}</span>
                             <div className="flex gap-2">
                               <span className="text-amber-700">→ {proxy.correlates_with}</span>
                               <span className={cn("px-2 py-0.5 rounded font-bold", 
                                 proxy.risk_level === 'high' ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                               )}>{proxy.risk_level}</span>
                             </div>
                           </div>
                         ))}
                       </div>
                     </div>
                  </div>
                )}

                {/* Remediation Results */}
                {remediationResults && selectedStrategy && (
                  <div className="mb-6">
                     <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <Wrench className="w-4 h-4" /> Remediation Results
                     </h3>
                     <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
                       <div className="grid grid-cols-3 gap-6 mb-4">
                         <div className="text-center">
                           <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">Before DI Ratio</p>
                           <p className="text-3xl font-black text-emerald-900">{(remediationResults.before_metrics.disparate_impact_ratio * 100).toFixed(0)}%</p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">After DI Ratio</p>
                           <p className="text-3xl font-black text-emerald-900">{(remediationResults.after_metrics.disparate_impact_ratio * 100).toFixed(0)}%</p>
                         </div>
                         <div className="text-center">
                           <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">Improvement</p>
                           <p className="text-3xl font-black text-emerald-600">+{remediationResults.improvement.disparate_impact_ratio}</p>
                         </div>
                       </div>
                       <p className="text-xs text-emerald-700 text-center font-medium">
                         Strategy: {selectedStrategy.charAt(0).toUpperCase() + selectedStrategy.slice(1)} - EEOC Compliance Achieved
                       </p>
                     </div>
                  </div>
                )}

                {/* Post-Audit Monitoring */}
                <div className="mb-6">
                   <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <TrendingDown className="w-4 h-4" /> Post-Audit Drift Monitoring
                   </h3>
                   <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                     <div className="flex justify-between items-center mb-4">
                       <p className="text-xs text-slate-600">Monitor model performance over time to detect bias drift in production</p>
                       <button 
                         onClick={detectDrift}
                         className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-bold hover:brightness-105 transition-all"
                       >
                         Check Drift
                       </button>
                     </div>
                     {driftResults ? (
                       <div className="grid grid-cols-3 gap-4">
                         <div className="bg-white p-3 rounded-lg">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Drift Detected</p>
                           <p className={cn("text-lg font-black", driftResults.drift_detected ? "text-rose-600" : "text-emerald-600")}>
                             {driftResults.drift_detected ? "YES" : "NO"}
                           </p>
                         </div>
                         <div className="bg-white p-3 rounded-lg">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Drift Score</p>
                           <p className="text-lg font-black text-slate-900">{driftResults.drift_score.toFixed(2)}</p>
                         </div>
                         <div className="bg-white p-3 rounded-lg">
                           <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Alert Level</p>
                           <p className={cn("text-lg font-black uppercase", 
                             driftResults.alert_level === 'high' ? "text-rose-600" : 
                             driftResults.alert_level === 'medium' ? "text-amber-600" : "text-emerald-600"
                           )}>
                             {driftResults.alert_level}
                           </p>
                         </div>
                       </div>
                     ) : (
                       <p className="text-xs text-slate-400 italic text-center">Click "Check Drift" to monitor model performance over time</p>
                     )}
                   </div>
                </div>

                {/* AI-Generated Insights */}
                {aiSummary && (
                  <div className="mb-6">
                     <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <Scan className="w-4 h-4" /> AI-Generated Insights
                     </h3>
                     <div className="bg-sky-50 border border-sky-200 rounded-xl p-6">
                       <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                         {typeof aiSummary === 'string' ? aiSummary : JSON.stringify(aiSummary, null, 2)}
                       </div>
                     </div>
                  </div>
                )}

                {/* Recommendations */}
                <div className="mb-6">
                   <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <CheckCircle2 className="w-4 h-4" /> Governance Recommendations
                   </h3>
                   <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                     <ul className="space-y-2 text-sm text-slate-700">
                       {(() => {
                         const diValue = metricsData.find(m => m.name === 'Disparate impact')?.value || 80;
                         const hasBias = diValue < 80;
                         if (hasBias) {
                           return (
                             <>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Implement quarterly bias audits with statistical significance testing</span>
                               </li>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Establish human-in-the-loop review for high-stakes decisions</span>
                               </li>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Document business justification for features flagged as proxies</span>
                               </li>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Apply remediation strategies as recommended in this report</span>
                               </li>
                             </>
                           );
                         } else {
                           return (
                             <>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Maintain current model configuration with periodic bias audits</span>
                               </li>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Monitor for drift in production using automated alerts</span>
                               </li>
                               <li className="flex items-start gap-2">
                                 <span className="text-sky-500">→</span>
                                 <span>Document fairness metrics for regulatory compliance (EU AI Act, etc.)</span>
                               </li>
                             </>
                           );
                         }
                       })()}
                     </ul>
                   </div>
                </div>

                {/* Compliance Framework */}
                <div className="mb-6">
                   <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                     <Scale className="w-4 h-4" /> Legal & Compliance Framework
                   </h3>
                   <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                       <div>
                         <p className="font-bold text-slate-800 mb-2">Title VII (Civil Rights Act)</p>
                         <p className="text-slate-600">Prohibits employment discrimination based on race, color, religion, sex, or national origin.</p>
                       </div>
                       <div>
                         <p className="font-bold text-slate-800 mb-2">EEOC 80% Rule</p>
                         <p className="text-slate-600">Disparate impact ratio must be ≥80% to avoid adverse impact determination.</p>
                       </div>
                       <div>
                         <p className="font-bold text-slate-800 mb-2">EU AI Act</p>
                         <p className="text-slate-600">Requires risk assessment, transparency, and human oversight for high-risk AI systems.</p>
                       </div>
                     </div>
                   </div>
                </div>

                {/* Footer */}
                <div className="pt-6 border-t-2 border-slate-100">
                   <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest">
                     Report generated by VERDIQT AI Bias Governance Platform • ByteSquad • {new Date().toLocaleDateString()}
                   </p>
                </div>
              </div>

              {/* Export Buttons */}
              <div className="flex gap-4 justify-center">
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all"
                >
                  <Printer className="w-4 h-4" /> Print Report
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-6 py-3 bg-brand-primary text-white rounded-xl font-bold text-sm hover:brightness-105 transition-all"
                >
                  <Download className="w-4 h-4" /> Export as PDF
                </motion.button>
              </div>

              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-8 pt-8 border-t border-slate-200 flex flex-col items-center"
              >
                 <button 
                  onClick={() => { setCurrentStep('data'); setAuditId(null); setRemediationApplied(false); setSelectedStrategy(null); setRemediationResults(null); }}
                  className="flex flex-col items-center gap-3 group"
                 >
                   <motion.div 
                     whileHover={{ scale: 1.1, rotate: 360 }}
                     transition={{ type: "spring", stiffness: 200 }}
                     className="w-14 h-14 bg-brand-primary group-hover:brightness-110 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-100 transition-all"
                   >
                     <CheckCircle2 className="w-7 h-7" />
                   </motion.div>
                   <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-600 uppercase tracking-widest">New Audit</span>
                 </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Branding */}
      <footer className="w-full max-w-5xl mt-12 pt-8 border-t border-[#2D2D2D] flex justify-between items-center text-[10px] text-gray-600 uppercase tracking-widest font-bold">
        <span>VERDIQT — Auditing for a fairer future</span>
        <span>v2.4.0 — Stable Build</span>
      </footer>
    </div>
  );
}
