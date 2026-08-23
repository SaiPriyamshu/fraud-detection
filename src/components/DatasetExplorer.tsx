import React, { useState } from 'react';
import {
  Database,
  Search,
  Filter,
  Plus,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowUpDown,
  Smartphone,
  ExternalLink
} from 'lucide-react';
import { DatasetRecord, TransactionPayload } from '../types';
import { extractTransactionFromDataset } from '../utils/fraudDetectionEngine';

interface DatasetExplorerProps {
  dataset: DatasetRecord[];
  onSelectTransactionToTest: (t: TransactionPayload) => void;
  onOpenAddModal: () => void;
  onPickRandom: () => void;
  isProcessing: boolean;
}

export const DatasetExplorer: React.FC<DatasetExplorerProps> = ({
  dataset,
  onSelectTransactionToTest,
  onOpenAddModal,
  onPickRandom,
  isProcessing
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [osFilter, setOsFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');

  const filteredData = dataset.filter(item => {
    const matchesSearch =
      item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.recipient_name && item.recipient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.recipient_category && item.recipient_category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.employment_status.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesOs = osFilter === 'all' || item.device_os === osFilter;
    const matchesRisk =
      riskFilter === 'all' ||
      (riskFilter === 'foreign' && item.foreign_request === 1) ||
      (riskFilter === 'fraud_device' && item.device_fraud_count > 0) ||
      (riskFilter === 'high_velocity' && item.velocity_6h > 10000);

    return matchesSearch && matchesOs && matchesRisk;
  });

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-100 text-[#5f259f] rounded-xl">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Historical Transaction Dataset</h2>
              <p className="text-xs text-slate-500">
                Viewing {filteredData.length} of {dataset.length} records matching the sample spreadsheet schema.
              </p>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center space-x-2.5 flex-wrap">
            <button
              onClick={onPickRandom}
              disabled={isProcessing}
              className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-500 text-purple-950 font-bold px-3.5 py-2 rounded-xl text-xs shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 fill-purple-950" />
              <span>Pick Random Row</span>
            </button>

            <button
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 bg-[#5f259f] hover:bg-[#4a1580] text-white font-bold px-4 py-2 rounded-xl text-xs shadow transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Record</span>
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-5 pt-4 border-t border-slate-100">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID, Merchant name, or category..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={osFilter}
              onChange={e => setOsFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-500"
            >
              <option value="all">All Device OS</option>
              <option value="windows">Windows</option>
              <option value="linux">Linux</option>
              <option value="other">Other</option>
              <option value="macintosh">Macintosh</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={riskFilter}
              onChange={e => setRiskFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-purple-500"
            >
              <option value="all">All Risk Attributes</option>
              <option value="foreign">Foreign Requests (1)</option>
              <option value="fraud_device">Prior Device Fraud (&gt;0)</option>
              <option value="high_velocity">High Velocity (&gt;10,000)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Dataset Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">ID / Customer</th>
                <th className="px-3 py-3">Age / Emp</th>
                <th className="px-3 py-3">Credit Risk</th>
                <th className="px-3 py-3">Device OS</th>
                <th className="px-3 py-3">Velocity 6h</th>
                <th className="px-3 py-3">Bank Mo</th>
                <th className="px-3 py-3">Foreign</th>
                <th className="px-4 py-3">Merchant / Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map((item) => {
                const isHighRisk = item.foreign_request === 1 || item.device_fraud_count > 0 || item.id.includes('FRAUD');
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-purple-50/40 transition-colors ${
                      isHighRisk ? 'bg-red-50/20' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-slate-900">{item.id}</div>
                      <span className="text-[10px] text-slate-500">{item.sender_name || 'Rahul Verma'}</span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="font-semibold text-slate-800">{item.customer_age} yrs</span>
                      <span className="text-[10px] text-slate-400 block">Emp: {item.employment_status}</span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className={`font-bold ${
                        item.credit_risk_score < 40 && item.credit_risk_score !== -99
                          ? 'text-red-600'
                          : 'text-slate-800'
                      }`}>
                        {item.credit_risk_score}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                        {item.device_os}
                      </span>
                      {item.device_fraud_count > 0 && (
                        <span className="text-[9px] font-bold text-red-600 block mt-0.5">
                          Fraud: {item.device_fraud_count}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 font-mono text-slate-600">
                      {Math.round(item.velocity_6h).toLocaleString()}
                    </td>

                    <td className="px-3 py-3.5 font-semibold text-slate-700">
                      {item.bank_months_count} mo
                    </td>

                    <td className="px-3 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.foreign_request === 1
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {item.foreign_request === 1 ? 'YES (1)' : 'NO (0)'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800 truncate max-w-[160px]">
                        {item.recipient_name || 'Swiggy Online'}
                      </div>
                      <span className="font-black text-[#5f259f] text-xs">
                        ₹{(item.amount_inr || 850).toLocaleString()}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => {
                          const payload = extractTransactionFromDataset(item);
                          onSelectTransactionToTest(payload);
                        }}
                        className="bg-[#5f259f] hover:bg-[#4a1580] text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition flex items-center gap-1 ml-auto cursor-pointer"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Test in TempPe</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
