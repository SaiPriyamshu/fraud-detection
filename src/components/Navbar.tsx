import React from 'react';
import { ShieldCheck, Smartphone, Cpu, Database, FileText, Zap, RefreshCw } from 'lucide-react';

interface NavbarProps {
  activeTab: 'phonepe' | 'workflow' | 'dataset' | 'logs';
  setActiveTab: (tab: 'phonepe' | 'workflow' | 'dataset' | 'logs') => void;
  onPickRandom: () => void;
  isProcessing: boolean;
  totalDatasetCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onPickRandom,
  isProcessing,
  totalDatasetCount
}) => {
  return (
    <header className="bg-[#5f259f] text-white border-b border-purple-800 shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
              <span className="text-[#5f259f] font-black text-2xl tracking-tighter">पे</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight">TempPe</span>
                <span className="bg-purple-950/70 border border-purple-400/40 text-purple-200 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> Fraud Shield AI
                </span>
              </div>
              <p className="text-xs text-purple-200/80">Real-Time UPI Payment & Agent Fraud Detection</p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <div className="hidden md:flex items-center space-x-1 bg-purple-950/40 p-1 rounded-xl border border-purple-800/60">
            <button
              id="tab-btn-phonepe"
              onClick={() => setActiveTab('phonepe')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'phonepe'
                  ? 'bg-white text-[#5f259f] shadow-sm'
                  : 'text-purple-100 hover:bg-purple-800/50'
              }`}
            >
              <Smartphone className="w-4 h-4" /> TempPe App
            </button>

            <button
              id="tab-btn-workflow"
              onClick={() => setActiveTab('workflow')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'workflow'
                  ? 'bg-white text-[#5f259f] shadow-sm'
                  : 'text-purple-100 hover:bg-purple-800/50'
              }`}
            >
              <Cpu className="w-4 h-4" /> n8n Agent Workflow
            </button>

            <button
              id="tab-btn-dataset"
              onClick={() => setActiveTab('dataset')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'dataset'
                  ? 'bg-white text-[#5f259f] shadow-sm'
                  : 'text-purple-100 hover:bg-purple-800/50'
              }`}
            >
              <Database className="w-4 h-4" /> Dataset ({totalDatasetCount})
            </button>

            <button
              id="tab-btn-logs"
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'logs'
                  ? 'bg-white text-[#5f259f] shadow-sm'
                  : 'text-purple-100 hover:bg-purple-800/50'
              }`}
            >
              <FileText className="w-4 h-4" /> SOC Audit Logs
            </button>
          </div>

          {/* Quick Random Transaction CTA Button */}
          <div className="flex items-center space-x-2">
            <button
              id="btn-nav-random-transaction"
              onClick={onPickRandom}
              disabled={isProcessing}
              className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-purple-950 font-bold px-3.5 py-2 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-950" />
              ) : (
                <Zap className="w-3.5 h-3.5 fill-purple-950 text-purple-950" />
              )}
              <span>Choose Random Transaction</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-purple-800 text-xs">
          <button
            onClick={() => setActiveTab('phonepe')}
            className={`flex flex-col items-center py-1 ${activeTab === 'phonepe' ? 'text-white font-bold' : 'text-purple-200'}`}
          >
            <Smartphone className="w-4 h-4" />
            <span>App</span>
          </button>
          <button
            onClick={() => setActiveTab('workflow')}
            className={`flex flex-col items-center py-1 ${activeTab === 'workflow' ? 'text-white font-bold' : 'text-purple-200'}`}
          >
            <Cpu className="w-4 h-4" />
            <span>Pipeline</span>
          </button>
          <button
            onClick={() => setActiveTab('dataset')}
            className={`flex flex-col items-center py-1 ${activeTab === 'dataset' ? 'text-white font-bold' : 'text-purple-200'}`}
          >
            <Database className="w-4 h-4" />
            <span>Dataset</span>
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex flex-col items-center py-1 ${activeTab === 'logs' ? 'text-white font-bold' : 'text-purple-200'}`}
          >
            <FileText className="w-4 h-4" />
            <span>Logs</span>
          </button>
        </div>
      </div>
    </header>
  );
};
