import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { PhonePeApp } from './components/PhonePeApp';
import { WorkflowInspector } from './components/WorkflowInspector';
import { DatasetExplorer } from './components/DatasetExplorer';
import { FraudAuditLogs } from './components/FraudAuditLogs';
import { AddDatasetModal } from './components/AddDatasetModal';
import { INITIAL_DATASET } from './data/sampleDataset';
import { extractTransactionFromDataset, executeFraudDetectionPipeline } from './utils/fraudDetectionEngine';
import { DatasetRecord, FraudAnalysisResponse, TransactionPayload } from './types';

export default function App() {
  const [dataset, setDataset] = useState<DatasetRecord[]>(INITIAL_DATASET);
  const [currentTransaction, setCurrentTransaction] = useState<TransactionPayload>(() =>
    extractTransactionFromDataset(INITIAL_DATASET[1]) // Start with Swiggy order
  );
  const [lastResult, setLastResult] = useState<FraudAnalysisResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<FraudAnalysisResponse[]>([]);
  const [activeTab, setActiveTab] = useState<'phonepe' | 'workflow' | 'dataset' | 'logs'>('phonepe');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Initialize first result on initial load
  useEffect(() => {
    const initialRes = executeFraudDetectionPipeline(currentTransaction);
    setLastResult(initialRes);
    setAuditLogs([initialRes]);
  }, []);

  // Fetch live dataset from server if available
  useEffect(() => {
    fetch('/api/dataset')
      .then(res => res.json())
      .then(data => {
        if (data && data.dataset && data.dataset.length) {
          setDataset(data.dataset);
        }
      })
      .catch(() => {
        // Fallback to local INITIAL_DATASET
      });
  }, []);

  // Execute fraud pipeline (hits server or fallback engine)
  const handleExecuteFraudPipeline = useCallback(async (customPayload?: TransactionPayload): Promise<FraudAnalysisResponse> => {
    setIsProcessing(true);
    const targetPayload = customPayload || currentTransaction;

    try {
      // Try hitting server API first
      const res = await fetch('/api/fraud-detection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction: targetPayload })
      });

      if (res.ok) {
        const data: FraudAnalysisResponse = await res.json();
        setLastResult(data);
        setAuditLogs(prev => [data, ...prev.slice(0, 99)]);
        setIsProcessing(false);
        return data;
      }
      throw new Error('Server returned non-200');
    } catch {
      // Client-side execution fallback
      const data = executeFraudDetectionPipeline(targetPayload);
      setLastResult(data);
      setAuditLogs(prev => [data, ...prev.slice(0, 99)]);
      setIsProcessing(false);
      return data;
    }
  }, [currentTransaction]);

  // Pick random transaction from dataset
  const handlePickRandom = useCallback(async (type: 'any' | 'fraud' | 'normal' = 'any') => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/random-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type })
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.transaction) {
          setCurrentTransaction(data.transaction);
          const pipelineRes = await handleExecuteFraudPipeline(data.transaction);
          setIsProcessing(false);
          return pipelineRes;
        }
      }
      throw new Error('Fallback random selection');
    } catch {
      // Client-side fallback random
      let pool = dataset;
      if (type === 'fraud') {
        pool = dataset.filter(d => d.foreign_request === 1 || d.device_fraud_count > 0 || (d.amount_inr && d.amount_inr > 40000));
        if (!pool.length) pool = dataset;
      } else if (type === 'normal') {
        pool = dataset.filter(d => d.foreign_request === 0 && d.device_fraud_count === 0 && (!d.amount_inr || d.amount_inr < 10000));
        if (!pool.length) pool = dataset;
      }

      const randomIndex = Math.floor(Math.random() * pool.length);
      const chosen = pool[randomIndex];
      const payload = extractTransactionFromDataset(chosen);
      setCurrentTransaction(payload);
      const pipelineRes = executeFraudDetectionPipeline(payload);
      setLastResult(pipelineRes);
      setAuditLogs(prev => [pipelineRes, ...prev.slice(0, 99)]);
      setIsProcessing(false);
      return pipelineRes;
    }
  }, [dataset, handleExecuteFraudPipeline]);

  // Add new record to dataset
  const handleAddDatasetRecord = async (newRecord: DatasetRecord) => {
    setDataset(prev => [newRecord, ...prev]);
    try {
      await fetch('/api/dataset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord)
      });
    } catch (err) {
      console.warn('Saved record to client state:', err);
    }
  };

  const handleSelectTransactionToTest = (t: TransactionPayload) => {
    setCurrentTransaction(t);
    handleExecuteFraudPipeline(t);
    setActiveTab('phonepe');
  };

  return (
    <div className="min-h-screen bg-[#f3f4f8] text-slate-900 flex flex-col font-sans selection:bg-purple-500 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onPickRandom={() => handlePickRandom('any')}
        isProcessing={isProcessing}
        totalDatasetCount={dataset.length}
      />

      {/* Main Tab Content View */}
      <main className="flex-1">
        {activeTab === 'phonepe' && (
          <PhonePeApp
            currentTransaction={currentTransaction}
            setCurrentTransaction={setCurrentTransaction}
            lastResult={lastResult}
            onExecuteFraudPipeline={handleExecuteFraudPipeline}
            onPickRandom={handlePickRandom}
            dataset={dataset}
            isProcessing={isProcessing}
            onViewWorkflowTab={() => setActiveTab('workflow')}
          />
        )}

        {activeTab === 'workflow' && (
          <WorkflowInspector
            lastResult={lastResult}
            onExecuteTestRun={() => handleExecuteFraudPipeline(currentTransaction)}
            isProcessing={isProcessing}
          />
        )}

        {activeTab === 'dataset' && (
          <DatasetExplorer
            dataset={dataset}
            onSelectTransactionToTest={handleSelectTransactionToTest}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onPickRandom={() => handlePickRandom('any')}
            isProcessing={isProcessing}
          />
        )}

        {activeTab === 'logs' && (
          <FraudAuditLogs logs={auditLogs} />
        )}
      </main>

      {/* Add New Record Modal */}
      <AddDatasetModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddRecord={handleAddDatasetRecord}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-medium">
            <span className="text-[#5f259f] font-black text-sm">पे PhonePe</span>
            <span>Fraud Shield AI &amp; Real-Time UPI Detection Agent</span>
          </div>
          <p className="text-slate-400 text-[11px]">
            Demonstrating real-time UPI fraud detection with historical datasets &amp; weighted agent reasoning.
          </p>
        </div>
      </footer>
    </div>
  );
}
