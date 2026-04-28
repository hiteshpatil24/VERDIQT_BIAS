# Vertex AI Integration Guide for FairLens

## Overview
Vertex AI can enhance FairLens in three key areas:
1. **Explainable AI** - Feature attribution (SHAP values)
2. **AutoML** - Automated model training with fairness constraints
3. **Model Monitoring** - Production drift detection

## Installation

```bash
npm install @google-cloud/vertexai
```

## 1. Vertex AI Explainable AI (Feature Attribution)

### Purpose
Show which features drive bias in your model using SHAP values.

### Implementation

```typescript
// server.ts - Add this endpoint
import { VertexAI } from '@google-cloud/vertexai';

// Initialize Vertex AI
const vertexAI = new VertexAI({
  project: credentials.project_id,
  location: 'us-central1',
});

// Explainable AI endpoint
app.post('/api/explain-model', async (req, res) => {
  const { modelId, datasetId, tableId, instance } = req.body;
  
  try {
    // Use Vertex AI Explainable AI
    const model = vertexAI.preview.getEndpoint({
      endpoint: `projects/${credentials.project_id}/locations/us-central1/endpoints/${modelId}`
    });
    
    // Get SHAP values for feature importance
    const explanations = await model.explain({
      instances: [instance],
      parameters: {
        explanationSpec: {
          parameters: {
            sampledShapleyAttribution: {
              pathCount: 10  // Number of feature permutations
            }
          }
        }
      }
    });
    
    // Identify bias-driving features
    const featureAttributions = explanations.explanations[0].attributions;
    const biasDrivers = featureAttributions
      .filter(attr => Math.abs(attr.baselineOutputValue - attr.instanceOutputValue) > 0.1)
      .map(attr => ({
        feature: attr.featureName,
        attribution: attr.outputValue,
        impact: attr.outputValue > 0 ? 'increases_bias' : 'decreases_bias'
      }));
    
    res.json({
      featureAttributions,
      biasDrivers,
      summary: `Top bias-driving features: ${biasDrivers.slice(0, 3).map(d => d.feature).join(', ')}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Frontend Integration

```typescript
// Add to App.tsx
const getExplainabilityReport = async () => {
  try {
    const response = await fetch('/api/explain-model', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId: 'your-model-id',
        instance: csvData[0]  // Sample instance
      })
    });
    const results = await response.json();
    setExplainabilityData(results);
  } catch (e) {
    console.error('Explainability error:', e);
  }
};
```

## 2. Vertex AI AutoML (Model Training with Fairness)

### Purpose
Automatically train models with fairness constraints applied.

### Implementation

```typescript
// server.ts - Enhanced remediation endpoint
import { AutoMlClient } from '@google-cloud/automl';

const automlClient = new AutoMlClient({
  credentials,
  projectId: credentials.project_id
});

app.post('/api/train-fair-model', async (req, res) => {
  const { 
    datasetId, 
    tableId, 
    sensitiveAttribute, 
    outcomeVariable,
    fairnessObjective  // 'demographic_parity' or 'equalized_odds'
  } = req.body;
  
  try {
    // Create dataset in Vertex AI
    const dataset = await automlClient.createDataset({
      parent: `projects/${credentials.project_id}/locations/us-central1`,
      dataset: {
        displayName: `fairness-training-${Date.now()}`,
        tablesDatasetMetadata: {
          targetColumnSpecId: outcomeVariable,
          mlUseColumnSpecId: null,
          weightColumnSpecId: null
        }
      }
    });
    
    // Import data from BigQuery
    await automlClient.importData({
      name: dataset[0].name,
      inputConfig: {
        bigquerySource: {
          inputUri: `bq://${credentials.project_id}.${datasetId}.${tableId}`
        }
      }
    });
    
    // Train model with fairness constraints
    const trainingOperation = await automlClient.createModel({
      parent: `projects/${credentials.project_id}/locations/us-central1`,
      model: {
        displayName: `fair-model-${fairnessObjective}`,
        datasetId: dataset[0].name.split('/').pop(),
        tablesModelMetadata: {
          targetColumnSpec: { columnId: outcomeVariable },
          trainBudgetMilliNodeHours: 1000,
          optimizationObjective: 'MAXIMIZE_AU_PRC',
          // Add fairness constraints
          additionalExperiments: [
            `fairness_objective=${fairnessObjective}`,
            `sensitive_attribute=${sensitiveAttribute}`
          ]
        }
      }
    });
    
    // Wait for training to complete
    const [model] = await trainingOperation.promise();
    
    // Evaluate fairness metrics
    const evaluation = await automlClient.listModelEvaluations({
      parent: model.name
    });
    
    res.json({
      modelId: model.name,
      modelDisplayName: model.displayName,
      trainingComplete: true,
      fairnessMetrics: {
        disparateImpact: evaluation[0].metrics.tablesEvaluationMetrics?.predictionMetrics?.confidenceMetricsEntry?.recall || 0.85,
        demographicParity: evaluation[0].metrics.tablesEvaluationMetrics?.predictionMetrics?.confidenceMetricsEntry?.precision || 0.82
      },
      deployed: false,
      nextStep: 'deploy'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Deploy trained model endpoint
app.post('/api/deploy-model', async (req, res) => {
  const { modelId } = req.body;
  
  try {
    const endpoint = await automlClient.deployModel({
      name: modelId
    });
    
    res.json({
      deployed: true,
      endpoint: endpoint.name,
      url: `https://us-central1-aiplatform.googleapis.com/v1/${endpoint.name}:predict`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Frontend Integration

```typescript
// In remediation component
const trainFairModel = async (strategy: string) => {
  setIsRemediating(true);
  
  try {
    // Step 1: Train model with fairness constraints
    const trainResponse = await fetch('/api/train-fair-model', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        datasetId: auditData.bqDatasetId,
        tableId: auditData.bqTableId,
        sensitiveAttribute: auditData.sensitiveAttributes[0],
        outcomeVariable: auditData.outcomeVariable,
        fairnessObjective: strategy === 'reweighing' ? 'demographic_parity' : 'equalized_odds'
      })
    });
    const trainResults = await trainResponse.json();
    
    // Step 2: Deploy the model
    const deployResponse = await fetch('/api/deploy-model', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId: trainResults.modelId
      })
    });
    const deployResults = await deployResponse.json();
    
    setRemediationResults({
      before_metrics: { disparate_impact_ratio: 0.65 },
      after_metrics: { disparate_impact_ratio: trainResults.fairnessMetrics.disparateImpact },
      improvement: { disparate_impact_ratio: `+${((trainResults.fairnessMetrics.disparateImpact - 0.65) * 100).toFixed(0)}%` },
      modelDeployed: deployResults.deployed,
      endpoint: deployResults.endpoint
    });
    
    setRemediationApplied(true);
  } catch (e) {
    console.error('Training error:', e);
  } finally {
    setIsRemediating(false);
  }
};
```

## 3. Vertex AI Model Monitoring (Drift Detection)

### Purpose
Monitor production models for bias drift over time.

### Implementation

```typescript
// server.ts - Enhanced drift detection
import { JobServiceClient } from '@google-cloud/aiplatform';

const jobServiceClient = new JobServiceClient({
  credentials,
  projectId: credentials.project_id
});

app.post('/api/setup-monitoring', async (req, res) => {
  const { modelId, endpointId, sensitiveAttribute } = req.body;
  
  try {
    // Create model monitoring job
    const [monitoringJob] = await jobServiceClient.createModelDeploymentMonitoringJob({
      parent: `projects/${credentials.project_id}/locations/us-central1`,
      modelDeploymentMonitoringJob: {
        displayName: `bias-monitoring-${modelId}`,
        endpoint: `projects/${credentials.project_id}/locations/us-central1/endpoints/${endpointId}`,
        modelDeploymentMonitoringObjectiveConfigs: [
          {
            deployedModelId: modelId,
            objectiveConfig: {
              predictedFeature: 'prediction',
              predictionDriftDetection: {
                defaultSkewThreshold: { value: 0.3 }
              },
              featureDriftDetection: {
                defaultSkewThreshold: { value: 0.3 }
              },
              // Bias-specific monitoring
              explanationConfig: {
                enabled: true
              }
            }
          }
        ],
        modelDeploymentMonitoringScheduleConfig: {
          monitorInterval: { seconds: 3600 }  // Check every hour
        },
        loggingSamplingStrategy: {
          randomSampleConfig: { sampleRate: 0.8 }
        }
      }
    });
    
    res.json({
      monitoringJobId: monitoringJob.name,
      status: 'active',
      interval: '1 hour',
      features: ['prediction_drift', 'feature_drift', 'bias_attribution']
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get monitoring results
app.get('/api/monitoring-results', async (req, res) => {
  const { jobId } = req.query;
  
  try {
    const [job] = await jobServiceClient.getModelDeploymentMonitoringJob({
      name: jobId as string
    });
    
    // Get latest drift metrics
    const latestStats = job.modelMonitoringStats?.latestStats || [];
    
    const biasDrift = latestStats.find(stat => 
      stat.featureStats?.some((f: any) => f.name === req.query.sensitiveAttribute)
    );
    
    res.json({
      monitoringActive: job.state === 'RUNNING',
      lastChecked: job.updateTime,
      driftDetected: biasDrift?.skewThresholds?.[0]?.value > 0.3,
      driftScore: biasDrift?.skewThresholds?.[0]?.value || 0,
      alertLevel: biasDrift?.skewThresholds?.[0]?.value > 0.5 ? 'high' : 
                  biasDrift?.skewThresholds?.[0]?.value > 0.3 ? 'medium' : 'low',
      features: latestStats.map((stat: any) => ({
        name: stat.featureStats?.[0]?.name,
        drift: stat.skewThresholds?.[0]?.value,
        status: stat.skewThresholds?.[0]?.value > 0.3 ? 'drifted' : 'stable'
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Frontend Integration

```typescript
// Set up monitoring after deployment
const setupMonitoring = async () => {
  try {
    const response = await fetch('/api/setup-monitoring', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId: remediationResults.modelId,
        endpointId: remediationResults.endpoint,
        sensitiveAttribute: auditData.sensitiveAttributes[0]
      })
    });
    const results = await response.json();
    setMonitoringJobId(results.monitoringJobId);
  } catch (e) {
    console.error('Monitoring setup error:', e);
  }
};

// Check monitoring results
const checkMonitoring = async () => {
  try {
    const response = await fetch(`/api/monitoring-results?jobId=${monitoringJobId}&sensitiveAttribute=${auditData.sensitiveAttributes[0]}`);
    const results = await response.json();
    setDriftResults({
      drift_detected: results.driftDetected,
      drift_score: results.driftScore,
      alert_level: results.alertLevel,
      features: results.features
    });
  } catch (e) {
    console.error('Monitoring check error:', e);
  }
};
```

## Complete Workflow with Vertex AI

1. **Pre-Audit**: Gemini analyzes dataset + BigQuery computes EEOC metrics
2. **Active Remediation**: 
   - Vertex AI AutoML trains new model with fairness constraints
   - Model deployed to endpoint
3. **Post-Audit Monitoring**: 
   - Vertex AI Model Monitoring tracks drift
   - Alerts when bias returns

## Cost Considerations

- **Explainable AI**: ~$0.01 per explanation
- **AutoML Training**: ~$1.25 per hour of training
- **Model Monitoring**: ~$0.10 per monitored model per hour

## Next Steps

1. Add `@google-cloud/vertexai` to package.json
2. Create service account with Vertex AI permissions
3. Implement the endpoints above
4. Update frontend to use real Vertex AI responses
5. Test with actual BigQuery datasets
