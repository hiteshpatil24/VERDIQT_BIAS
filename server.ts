import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { BigQuery } from '@google-cloud/bigquery';
import { VertexAI } from '@google-cloud/vertexai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Google Cloud Clients
  let bqConfig: any = {};
  let vertexConfig: any = {};

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
    try {
      const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
      bqConfig = { credentials, projectId: credentials.project_id };
      vertexConfig = { project: credentials.project_id, location: process.env.VERTEX_AI_LOCATION || 'us-central1', googleAuthOptions: { credentials } };
    } catch (e) {
      console.error("Invalid GOOGLE_APPLICATION_CREDENTIALS_JSON", e);
    }
  }

  const bigquery = bqConfig.projectId ? new BigQuery(bqConfig) : null;
  const vertexAI = vertexConfig.project ? new VertexAI(vertexConfig) : null;

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', bqActive: !!bigquery, vertexActive: !!vertexAI });
  });

  // Advanced Bias Audit with BigQuery
  app.post('/api/advanced-audit', async (req, res) => {
    if (!bigquery) {
      return res.status(500).json({ error: "BigQuery not configured" });
    }

    const { datasetId, tableId, sensitiveAttribute, outcomeVariable } = req.body;
    
    try {
      // Example Query for Disparate Impact Ratio
      const query = `
        SELECT 
          ${sensitiveAttribute},
          AVG(CASE WHEN ${outcomeVariable} = 1 THEN 1 ELSE 0 END) as approval_rate,
          COUNT(*) as group_size
        FROM \`${bqConfig.projectId}.${datasetId}.${tableId}\`
        GROUP BY 1
      `;
      
      const [job] = await bigquery.createQueryJob({ query });
      const [rows] = await job.getQueryResults();
      
      res.json({ rows, source: 'BigQuery' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vertex AI Powered Reasoning
  app.post('/api/vertex-analyze', async (req, res) => {
    if (!vertexAI) {
      return res.status(500).json({ error: "Vertex AI not configured" });
    }

    const { prompt } = req.body;
    try {
      const generativeModel = vertexAI.getGenerativeModel({
        model: 'gemini-1.5-pro',
      });

      const response = await generativeModel.generateContent(prompt);
      const text = response.response.candidates?.[0].content.parts[0].text;
      res.json({ text });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
