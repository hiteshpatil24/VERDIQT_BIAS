import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Scale, 
  Shield, 
  Scan, 
  Wrench, 
  ArrowRight, 
  CheckCircle2,
  FileText,
  BarChart3,
  Database
} from 'lucide-react';
import { cn } from '../lib/utils';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    id: 'welcome',
    title: 'Welcome to VERDIQT',
    subtitle: 'AI Bias Governance Platform',
    description: 'Ensure fairness and compliance in your AI systems with comprehensive bias detection and remediation.',
    icon: Scale,
    color: 'bg-brand-primary'
  },
  {
    id: 'pre-audit',
    title: 'Pre-Audit Dataset Inspection',
    subtitle: 'Step 1 of 4',
    description: 'Upload any dataset and our AI will automatically identify protected attributes and proxy variables that could lead to bias.',
    icon: Scan,
    features: [
      'Automatic schema analysis',
      'Proxy variable detection',
      'Protected attribute identification',
      'Risk assessment scoring'
    ],
    color: 'bg-sky-500'
  },
  {
    id: 'analysis',
    title: 'AI-Powered Bias Analysis',
    subtitle: 'Step 2 of 4',
    description: 'Gemini AI generates plain-English audit reports with EEOC compliance checks and civil rights assessments.',
    icon: BarChart3,
    features: [
      'EEOC 80% Rule compliance',
      'Disparate impact calculation',
      'Title VII / ADA / ADEA checks',
      'Statistical parity metrics'
    ],
    color: 'bg-violet-500'
  },
  {
    id: 'remediation',
    title: 'Active Remediation',
    subtitle: 'Step 3 of 4',
    description: 'Apply AI-recommended fixes: reweighing, threshold optimization, or adversarial debiasing. See before/after results.',
    icon: Wrench,
    features: [
      'One-click remediation',
      'Before/after metrics',
      'Fairness constraint training',
      'Vertex AI AutoML integration'
    ],
    color: 'bg-emerald-500'
  },
  {
    id: 'monitoring',
    title: 'Post-Audit Monitoring',
    subtitle: 'Step 4 of 4',
    description: 'Continuously monitor for bias drift after deployment. Get alerts when your model needs retraining.',
    icon: Shield,
    features: [
      'Real-time drift detection',
      'Statistical distribution tracking',
      'Automated retraining alerts',
      'Audit trail for compliance'
    ],
    color: 'bg-amber-500'
  }
];

export function Onboarding({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const step = steps[currentStep];
  const Icon = step.icon;
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="fixed inset-0 bg-slate-900 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Progress Bar */}
        <div className="flex gap-2 mb-8">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={cn(
                "h-1 flex-1 rounded-full transition-all duration-500",
                idx <= currentStep ? "bg-brand-primary" : "bg-slate-700"
              )}
            />
          ))}
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: direction > 0 ? 50 : -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -50 : 50 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl"
          >
            {/* Icon Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg", step.color)}>
                <Icon className="w-8 h-8" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  {step.subtitle}
                </p>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                  {step.title}
                </h2>
              </div>
            </div>

            {/* Description */}
            <p className="text-slate-600 text-lg leading-relaxed mb-8">
              {step.description}
            </p>

            {/* Features Grid */}
            {step.features && (
              <div className="grid grid-cols-2 gap-4 mb-8">
                {step.features.map((feature, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl"
                  >
                    <CheckCircle2 className="w-5 h-5 text-brand-primary flex-shrink-0" />
                    <span className="text-sm font-medium text-slate-700">{feature}</span>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Welcome Screen Special Content */}
            {currentStep === 0 && (
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="text-center p-4 bg-slate-50 rounded-2xl">
                  <Database className="w-8 h-8 text-sky-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">Any Dataset</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-2xl">
                  <Scan className="w-8 h-8 text-violet-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">AI Analysis</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-2xl">
                  <FileText className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">Compliance Ready</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleSkip}
                className="text-slate-400 hover:text-slate-600 text-sm font-medium transition-colors"
              >
                Skip onboarding
              </button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                className={cn(
                  "flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-white shadow-lg transition-all",
                  isLastStep ? "bg-emerald-500 hover:bg-emerald-600" : "bg-brand-primary hover:brightness-110"
                )}
              >
                {isLastStep ? (
                  <>
                    Get Started <CheckCircle2 className="w-5 h-5" />
                  </>
                ) : (
                  <>
                    Next <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Step Counter */}
        <p className="text-center text-slate-500 text-sm mt-6">
          Step {currentStep + 1} of {steps.length}
        </p>
      </div>
    </div>
  );
}

export default Onboarding;
