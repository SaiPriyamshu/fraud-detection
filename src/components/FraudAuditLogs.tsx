import React, { useState } from 'react';
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Download,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { FraudAnalysisResponse } from '../types';

interface FraudAuditLogsProps {
  logs: FraudAnalysisResponse[];
}

export const FraudAuditLogs: React.FC<FraudAuditLogsProps> = ({ logs }) => {
  const [filterDecision, setFilterDecision] = useState<string>('all');
  const [expandedLogKey, setExpandedLogKey] = useState<string | null>(null);

  const filteredLogs = logs.filter(log => {
    if (filterDecision === 'all') return true;
    return log.decision === filterDecision;
  });

  const total = logs.length;
  const approvedCount = logs.filter(l => l.decision === 'APPROVE').length;
  const reviewCount = logs.filter(l => l.decision === 'REVIEW').length;
  const blockedCount = logs.filter(l => l.decision === 'BLOCK' || l.decision === 'ALERT').length;

  const exportCSV = () => {
    if (!logs.length) return;
    const headers = ['Transaction ID', 'Status', 'Decision', 'Risk Level', 'Risk Score', 'Rule Score', 'AI Score', 'Amount INR', 'Merchant', 'Explanation', 'Timestamp'];
    const rows = logs.map(l => [
      l.transaction_id,
      l.status,
      l.decision,
      l.risk_level,
      l.risk_score,
      l.rule_score,
      l.ai_risk_score,
      l.transaction.amount,
      `"${l.transaction.merchant.replace(/"/g, '""')}"`,
      `"${l.fraud_explanation.replace(/"/g, '""')}"`,
      l.timestamp
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `temppe_fraud_shield_audit_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Total Audited</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{total}</p>
          <span className="text-[10px] text-slate-400">All Live Transactions</span>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[11px] font-bold text-emerald-600 uppercase flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{approvedCount}</p>
          <span className="text-[10px] text-slate-400">Low Risk (≤29)</span>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[11px] font-bold text-amber-600 uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Under Review
          </span>
          <p className="text-2xl font-black text-amber-600 mt-1">{reviewCount}</p>
          <span className="text-[10px] text-slate-400">Medium Risk (30-59)</span>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[11px] font-bold text-red-600 uppercase flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Blocked & Alerted
          </span>
          <p className="text-2xl font-black text-red-600 mt-1">{blockedCount}</p>
          <span className="text-[10px] text-slate-400">High / Critical (≥60)</span>
        </div>
      </div>

      {/* Audit Log Table Header */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-purple-100 text-[#5f259f] rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Security Operations Center (SOC) Logs</h2>
              <p className="text-xs text-slate-500">Real-time audit log of all processed payment transactions.</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={filterDecision}
              onChange={e => setFilterDecision(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Decisions</option>
              <option value="APPROVE">APPROVE</option>
              <option value="REVIEW">REVIEW</option>
              <option value="BLOCK">BLOCK</option>
              <option value="ALERT">ALERT</option>
            </select>

            <button
              onClick={exportCSV}
              disabled={!logs.length}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-xl text-xs transition cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-400 text-xs">
            <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p>No audit logs available yet. Initiate a transaction in the TempPe simulator or run the n8n pipeline.</p>
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const uniqueKey = `${log.transaction_id}-${log.timestamp}-${index}`;
            const isExpanded = expandedLogKey === uniqueKey;
            return (
              <div
                key={uniqueKey}
                className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 hover:border-purple-200 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                      log.decision === 'APPROVE'
                        ? 'bg-emerald-100 text-emerald-700'
                        : log.decision === 'REVIEW'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {log.decision === 'APPROVE' ? '✓' : log.decision === 'REVIEW' ? '!' : '✕'}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-xs">{log.transaction_id}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          log.decision === 'APPROVE'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : log.decision === 'REVIEW'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}>
                          {log.decision} ({log.risk_score}/100)
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        ₹{log.transaction.amount.toLocaleString()} to {log.transaction.merchant} • {new Date(log.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 self-end sm:self-center">
                    <div className="text-right text-xs">
                      <span className="text-slate-400 block text-[10px]">Rule / AI Score</span>
                      <span className="font-mono font-bold text-slate-700">{log.rule_score} / {log.ai_risk_score}</span>
                    </div>

                    <button
                      onClick={() => setExpandedLogKey(isExpanded ? null : uniqueKey)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                    >
                      <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs space-y-2">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <span className="font-bold text-slate-700 block mb-1">Fraud Shield Explanation:</span>
                      <p className="text-slate-600 leading-relaxed">{log.fraud_explanation}</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">Payment Method</span>
                        <span className="font-bold text-slate-800">{log.transaction.payment_method}</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">Fraud Probability</span>
                        <span className="font-bold text-slate-800">{Math.round((log.fraud_probability || 0) * 100)}%</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">Processing Time</span>
                        <span className="font-bold text-slate-800">{log.processing_time_ms} ms</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 block">Action Recommended</span>
                        <span className="font-bold text-slate-800 truncate block">{log.recommended_action}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
