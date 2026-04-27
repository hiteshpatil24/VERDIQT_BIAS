export interface Scenario {
  id: string;
  title: string;
  description: string;
}

export type Step = 'data' | 'configure' | 'analyse' | 'results' | 'fix' | 'report';

export interface AuditData {
  scenarioId: string;
  datasetName: string;
  outcomeVariable: string;
  numberOfRecords: string;
  timePeriod: string;
  sensitiveAttributes: string[];
  fairnessMetrics: string[];
  thresholds: {
    disparateImpact: number;
    maxDisparity: number;
  };
  sourceMode?: 'upload' | 'bigquery';
  bqDatasetId?: string;
  bqTableId?: string;
  columns?: string[];
}

export const SCENARIOS: Scenario[] = [
  { id: 'hiring', title: 'Job Hiring', description: 'Candidate selection AI' },
  { id: 'loan', title: 'Bank Loan', description: 'Credit approval model' },
  { id: 'medical', title: 'Medical Care', description: 'Treatment priority system' },
  { id: 'education', title: 'Education', description: 'Admissions AI' },
  { id: 'housing', title: 'Housing Rental', description: 'Tenant scoring model' },
  { id: 'justice', title: 'Criminal Justice', description: 'Parole decision system' },
];

export const SENSITIVE_ATTRIBUTES = [
  'Gender', 'Race', 'Age group', 'Disability', 'Veteran status', 'Religion'
];

export const FAIRNESS_METRICS = [
  { id: 'dp', title: 'Demographic parity' },
  { id: 'eo', title: 'Equal opportunity' },
  { id: 'pp', title: 'Predictive parity' },
  { id: 'di', title: 'Disparate impact (80% rule)' },
  { id: 'cg', title: 'Calibration by group' },
  { id: 'if', title: 'Individual fairness' },
  { id: 'cf', title: 'Counterfactual fairness' },
  { id: 'fpr', title: 'False positive rate parity' },
];
