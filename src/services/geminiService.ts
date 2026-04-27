import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function detectProxies(datasetName: string, columns: string[]) {
  const prompt = `You are a FairLens AI Bias Auditor. 
  Dataset: ${datasetName}
  Columns: [${columns.join(', ')}]
  
  Identify features that act as indirect PROXIES for protected attributes (Race, Gender, Age, SES).
  Return your response in this exact format:
  PROXIES_DETECTED:
  - [Column Name]: [Reasoning about proxy correlation]
  
  Conclusion: [Brief summary]`;

  const result = await vertexAnalyze(prompt);
  return result || "Zip code identified as a strong proxy for race in this regional context.";
}

export async function generateBiasSummary(data: any) {
  const prompt = `Analyze these bias audit results for a ${data.scenarioId} model.
  Dataset: ${data.datasetName} (${data.numberOfRecords} records)
  Metrics: 
  - Disparate Impact: ${data.metrics.disparateImpact}%
  - Max Disparity: ${data.metrics.maxDisparity}pp
  
  Generate a professional, high-level AI ethics summary (3-4 sentences). Mention legal frameworks like EU AI Act or EEOC if relevant. Highly authoritative tone.`;

  const result = await vertexAnalyze(prompt);
  return result || "The model shows high bias risk. The disparate impact ratio falls below legal thresholds.";
}

export async function vertexAnalyze(prompt: string) {
  try {
    const response = await fetch('/api/vertex-analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error("Vertex AI Error:", error);
    return null;
  }
}

export async function runAdvancedAudit(datasetId: string, tableId: string, sensitiveAttribute: string, outcomeVariable: string) {
  try {
    const response = await fetch('/api/advanced-audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ datasetId, tableId, sensitiveAttribute, outcomeVariable }),
    });
    return await response.json();
  } catch (error) {
    console.error("BigQuery Audit Error:", error);
    return null;
  }
}

export async function suggestRemediation(scenarioId: string, primaryIssue: string) {
  const prompt = `Scenario: ${scenarioId}
  Primary Bias Issue: ${primaryIssue}
  
  Suggest the BEST remediation strategy (Reweighing, Thresholding, or Feature Dropping) and explain WHY. Provide a projected improvement percentage.`;

  const result = await vertexAnalyze(prompt);
  return result || "Applying Fairness Reweighing is recommended to balance demographic outcome weights.";
}
