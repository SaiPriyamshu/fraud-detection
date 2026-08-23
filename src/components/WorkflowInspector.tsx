import React, { useState } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Database,
  Bot,
  Zap,
  Globe,
  BellRing,
  Layers,
  Sparkles,
  Play,
  Code,
  FileJson,
  Radio
} from 'lucide-react';
import { FraudAnalysisResponse, PipelineStepLog } from '../types';

interface WorkflowInspectorProps {
  lastResult: FraudAnalysisResponse | null;
  onExecuteTestRun: () => void;
  isProcessing: boolean;
}

export const WorkflowInspector: React.FC<WorkflowInspectorProps> = ({
  lastResult,
  onExecuteTestRun,
  isProcessing
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('ai_fraud_analyst');

  const nodes = [
    {
      id: 'webhook_received',
      name: 'Webhook - Payment Received',
      type: 'Webhook Trigger',
      icon: Radio,
      color: 'border-blue-400 bg-blue-50/70 text-blue-800',
      description: 'POST /fraud-detection webhook listener receiving TempPe UPI payload.'
    },
    {
      id: 'validate_txn',
      name: 'Validate Transaction',
      type: 'Code Node',
      icon: Code,
      color: 'border-indigo-400 bg-indigo-50/70 text-indigo-800',
      description: 'Checks required fields, negative amounts, timestamp validity.'
    },
    {
      id: 'check_duplicate',
      name: 'Check Duplicate',
      type: 'DataTable Lookup',
      icon: Database,
      color: 'border-cyan-400 bg-cyan-50/70 text-cyan-800',
      description: 'Matches transaction_id against historical database to block replay attacks.'
    },
    {
      id: 'prepare_features',
      name: 'Prepare Features',
      type: 'Code Node (Feature Extractor)',
      icon: Layers,
      color: 'border-purple-400 bg-purple-50/70 text-purple-800',
      description: 'Calculates amount multiplier, deviations, device risk, location anomaly.'
    },
    {
      id: 'fraud_rules_engine',
      name: 'Fraud Rules Engine',
      type: 'Deterministic Heuristics (40%)',
      icon: Zap,
      color: 'border-amber-400 bg-amber-50/70 text-amber-800',
      description: 'Evaluates static risk bounds (high amount +20, new account +20, location +20, combo boost).'
    },
    {
      id: 'ai_fraud_analyst',
      name: 'AI Fraud Analyst Agent',
      type: 'LangChain AI Agent (60%)',
      icon: Bot,
      color: 'border-fuchsia-500 bg-fuchsia-50/70 text-fuchsia-900',
      description: 'Multi-variable behavioral synthesis with JSON Schema structured output parser.'
    },
    {
      id: 'calc_final_score',
      name: 'Calculate Final Risk Score',
      type: 'Weighted Fusion Engine',
      icon: Sparkles,
      color: 'border-emerald-400 bg-emerald-50/70 text-emerald-800',
      description: 'Final Risk = (Rule Score * 0.4) + (AI Score * 0.6) with safe fallback.'
    },
    {
      id: 'risk_classification',
      name: 'Risk Classification & Route',
      type: 'Switch Router (4-Way)',
      icon: ShieldAlert,
      color: 'border-rose-400 bg-rose-50/70 text-rose-800',
      description: 'Routes by risk level: LOW (Approve), MEDIUM (Review), HIGH (Block), CRITICAL (Alert).'
    },
    {
      id: 'critical_fraud_alert',
      name: 'Critical Fraud Alert',
      type: 'HTTP Request (Discord / Slack)',
      icon: BellRing,
      color: 'border-red-500 bg-red-50/70 text-red-900',
      description: 'Pushes instant SOC alert notification payload for high-severity fraud.'
    }
  ];

  const currentStepLog = lastResult?.pipeline_steps?.find(s => s.node_id === selectedNodeId);

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      {/* Header Info */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-[#5f259f] text-white rounded-xl shadow-xs">
                <Cpu className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">n8n Real-Time Payment Fraud Detection Workflow</h2>
                <p className="text-xs text-slate-500">
                  Interactive agent graph reproducing the exact nodes, feature extractions, rule math, and AI reasoning.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onExecuteTestRun}
              disabled={isProcessing}
              className="flex items-center gap-2 bg-[#5f259f] hover:bg-[#4a1580] disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow transition cursor-pointer"
            >
              <Play className={`w-4 h-4 fill-white ${isProcessing ? 'animate-spin' : ''}`} />
              <span>Run Pipeline On Current Transaction</span>
            </button>
          </div>
        </div>

        {/* Pipeline Architecture Banner */}
        <div className="mt-4 p-3 bg-purple-50/60 rounded-xl border border-purple-200 text-xs text-purple-900 flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">Pipeline Formula:</span>
          <span className="font-mono bg-white px-2 py-0.5 rounded border border-purple-300">
            Final Risk = (Deterministic Rules × 0.4) + (AI Agent Reasoning × 0.6)
          </span>
          <span className="text-[11px] text-purple-700">
            Decision Thresholds: ≤29 Low (Approve) | 30-59 Med (Review) | 60-84 High (Block) | ≥85 Critical (SOC Alert)
          </span>
        </div>
      </div>

      {/* Main Workflow View: Visual Graph on Top/Left + Node Inspector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Node Flow Graph */}
        <div className="lg:col-span-7 space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Execution Flow & Active Nodes
          </h3>

          <div className="space-y-3">
            {nodes.map((node, index) => {
              const Icon = node.icon;
              const isSelected = selectedNodeId === node.id;
              const stepLog = lastResult?.pipeline_steps?.find(s => s.node_id === node.id);
              const isExecuted = !!stepLog;

              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${
                    isSelected
                      ? `${node.color} ring-2 ring-purple-600 shadow-md scale-[1.01]`
                      : isExecuted
                      ? 'bg-white border-slate-300 hover:border-purple-300'
                      : 'bg-slate-50 border-dashed border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isSelected ? 'bg-white text-purple-900 shadow-xs' : 'bg-slate-100 text-slate-700'
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{node.name}</span>
                          <span className="text-[10px] bg-white/80 border border-slate-200 px-1.5 py-0.5 rounded font-mono text-slate-600">
                            {node.type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{node.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {isExecuted && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {stepLog.execution_time_ms}ms
                        </span>
                      )}
                      <span className="text-xs text-slate-400">Step {index + 1}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Deep Node Inspector */}
        <div className="lg:col-span-5 sticky top-20">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center space-x-2">
                <span className="p-1.5 bg-purple-100 text-[#5f259f] rounded-lg">
                  <FileJson className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm text-slate-900">Node Inspector & Payloads</h3>
              </div>
              <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                {selectedNodeId}
              </span>
            </div>

            {currentStepLog ? (
              <div className="space-y-4 text-xs">
                {/* Node Summary */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-700 block mb-1">{currentStepLog.node_name}</span>
                  <p className="text-slate-600 leading-relaxed">{currentStepLog.description}</p>
                </div>

                {/* Node Input JSON */}
                <div>
                  <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">
                    Input Data Stream
                  </span>
                  <pre className="bg-slate-900 text-emerald-400 p-3 rounded-xl overflow-x-auto text-[11px] font-mono max-h-48 border border-slate-800">
                    {JSON.stringify(currentStepLog.input, null, 2)}
                  </pre>
                </div>

                {/* Node Output JSON */}
                <div>
                  <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">
                    Output Produced
                  </span>
                  <pre className="bg-slate-900 text-purple-300 p-3 rounded-xl overflow-x-auto text-[11px] font-mono max-h-56 border border-slate-800">
                    {JSON.stringify(currentStepLog.output, null, 2)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                <Cpu className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p>Run a transaction to view live telemetry for this node.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
