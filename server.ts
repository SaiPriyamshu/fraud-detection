import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { INITIAL_DATASET } from './src/data/sampleDataset.ts';
import { extractTransactionFromDataset, executeFraudDetectionPipeline } from './src/utils/fraudDetectionEngine.ts';
import { DatasetRecord, FraudAnalysisResponse, TransactionPayload } from './src/types.ts';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory dataset store initialized with dataset records
let currentDataset: DatasetRecord[] = [...INITIAL_DATASET];
const auditLogs: FraudAnalysisResponse[] = [];

// Lazy Gemini AI Client initialization
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    try {
      aiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });
    } catch (err) {
      console.warn('Failed to initialize GoogleGenAI client:', err);
    }
  }
  return aiClient;
}

// 1. Get all dataset rows
app.get('/api/dataset', (req, res) => {
  res.json({
    total: currentDataset.length,
    dataset: currentDataset
  });
});

// 2. Add new dataset row (in identical format as requested)
app.post('/api/dataset', (req, res) => {
  const newRow: DatasetRecord = req.body;
  if (!newRow.id) {
    newRow.id = `TXN-DS-${String(currentDataset.length + 1).padStart(3, '0')}`;
  }
  currentDataset.unshift(newRow);
  res.status(201).json({
    message: 'Record successfully added to dataset',
    record: newRow,
    total: currentDataset.length
  });
});

// 3. Pick a random transaction from the dataset
app.post('/api/random-transaction', (req, res) => {
  const filterType = req.body.type; // 'any' | 'fraud' | 'normal'
  let pool = currentDataset;

  if (filterType === 'fraud') {
    pool = currentDataset.filter(d => d.foreign_request === 1 || d.device_fraud_count > 0 || (d.amount_inr && d.amount_inr > 40000));
    if (!pool.length) pool = currentDataset;
  } else if (filterType === 'normal') {
    pool = currentDataset.filter(d => d.foreign_request === 0 && d.device_fraud_count === 0 && (!d.amount_inr || d.amount_inr < 10000));
    if (!pool.length) pool = currentDataset;
  }

  const randomIndex = Math.floor(Math.random() * pool.length);
  const selectedRecord = pool[randomIndex];
  const transactionPayload = extractTransactionFromDataset(selectedRecord);

  res.json({
    dataset_record: selectedRecord,
    transaction: transactionPayload
  });
});

// 4. Real-time Payment Fraud Detection Webhook & Agent Endpoint (Replicating n8n workflow)
app.post('/api/fraud-detection', async (req, res) => {
  try {
    const rawPayload: TransactionPayload = (req.body && req.body.transaction) ? req.body.transaction : req.body;

    let aiOverride = null;
    const ai = getGeminiClient();

    // If Gemini API is accessible, execute the AI Fraud Analyst Agent prompt with multi-model resiliency
    if (ai) {
      const prompt = `You are a specialized Payment Fraud Detection Analyst Agent for TempPe UPI.
Analyze the following payment transaction and behavioral telemetry.

TRANSACTION:
${JSON.stringify(rawPayload, null, 2)}

Evaluate risk parameters:
- Transaction amount deviation vs previous historical average
- Geographic location and foreign routing
- Device fingerprint anomaly or new device
- Velocity / frequency spikes
- Account age and credit risk profile
- Payment method & merchant risk

Return a strict JSON object matching:
{
  "ai_risk_score": <number 0-100>,
  "risk_level": <"LOW"|"MEDIUM"|"HIGH"|"CRITICAL">,
  "fraud_probability": <number 0.0-1.0>,
  "decision": <"APPROVE"|"REVIEW"|"BLOCK"|"ALERT">,
  "reasons": [<string explanation points>],
  "detected_patterns": [<string flags like UNUSUAL_VOLUME_SURGE, CROSS_BORDER_ANOMALY, etc.>],
  "recommended_action": <string recommended outcome>
}`;

      const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.7-flash'];
      for (const modelName of modelsToTry) {
        try {
          const geminiRes = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  ai_risk_score: { type: Type.NUMBER, description: '0 to 100' },
                  risk_level: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
                  fraud_probability: { type: Type.NUMBER, description: '0.0 to 1.0' },
                  decision: { type: Type.STRING, enum: ['APPROVE', 'REVIEW', 'BLOCK', 'ALERT'] },
                  reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
                  detected_patterns: { type: Type.ARRAY, items: { type: Type.STRING } },
                  recommended_action: { type: Type.STRING }
                },
                required: ['ai_risk_score', 'risk_level', 'fraud_probability', 'decision', 'reasons', 'detected_patterns', 'recommended_action']
              }
            }
          });

          if (geminiRes.text) {
            aiOverride = JSON.parse(geminiRes.text.trim());
            break; // Success!
          }
        } catch (geminiErr: any) {
          // If 503 high demand or model error, continue to next model candidate
          console.warn(`Gemini (${modelName}) unavailable (${geminiErr?.status || geminiErr?.message || 'Error'}). Trying next or fallback.`);
        }
      }
    }

    // Execute the complete n8n pipeline logic (feature preparation, rules engine, AI fusion, scoring, routing, logging)
    const result = executeFraudDetectionPipeline(rawPayload, aiOverride || undefined);

    // Save to audit log
    auditLogs.unshift(result);
    if (auditLogs.length > 100) auditLogs.pop();

    res.json(result);
  } catch (error: any) {
    console.error('Fraud detection pipeline error:', error);
    res.status(500).json({
      status: 'ERROR',
      error: error.message || 'Internal fraud detection error'
    });
  }
});

// 5. Get Audit Logs
app.get('/api/logs', (req, res) => {
  res.json({
    total: auditLogs.length,
    logs: auditLogs
  });
});

// 6. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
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
    console.log(`PhonePe Fraud Shield Server running on port ${PORT}`);
  });
}

startServer();
