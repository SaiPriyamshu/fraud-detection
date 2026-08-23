import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Lock,
  QrCode,
  Bell,
  Sparkles,
  RefreshCw,
  Send,
  Building2,
  UserCheck,
  CreditCard,
  Zap,
  Info,
  ExternalLink,
  Sliders,
  Check,
  Bot,
  Cpu,
  Layers,
  Radio,
  Code,
  Database,
  BellRing
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { TransactionPayload, FraudAnalysisResponse, DatasetRecord } from '../types';
import { USER_SAVED_ACCOUNTS, MOCK_RECIPIENTS } from '../data/sampleDataset';
import { playPhonePeSuccessChime, playFraudWarningSound, playCriticalAlertSound } from '../utils/audio';

interface PhonePeAppProps {
  currentTransaction: TransactionPayload;
  setCurrentTransaction: React.Dispatch<React.SetStateAction<TransactionPayload>>;
  lastResult: FraudAnalysisResponse | null;
  onExecuteFraudPipeline: (customPayload?: TransactionPayload) => Promise<FraudAnalysisResponse>;
  onPickRandom: (type?: 'any' | 'fraud' | 'normal') => void;
  dataset: DatasetRecord[];
  isProcessing: boolean;
  onViewWorkflowTab: () => void;
}

export const PhonePeApp: React.FC<PhonePeAppProps> = ({
  currentTransaction,
  setCurrentTransaction,
  lastResult,
  onExecuteFraudPipeline,
  onPickRandom,
  dataset,
  isProcessing,
  onViewWorkflowTab
}) => {
  const [activeStep, setActiveStep] = useState<'details' | 'pin' | 'processing' | 'result' | 'graph'>('details');
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [selectedBankId, setSelectedBankId] = useState<string>('acc-1');
  const [note, setNote] = useState<string>('Payment via TempPe UPI');
  const [selectedMobileNodeId, setSelectedMobileNodeId] = useState<string | null>('ai_fraud_analyst');

  const selectedAccount = USER_SAVED_ACCOUNTS.find(a => a.id === selectedBankId) || USER_SAVED_ACCOUNTS[0];

  const handleAmountChange = (newAmount: number) => {
    setCurrentTransaction(prev => ({
      ...prev,
      amount: Math.max(1, newAmount)
    }));
  };

  const handleKeypadPress = (val: string) => {
    if (enteredPin.length < 6) {
      const updated = enteredPin + val;
      setEnteredPin(updated);
      if (updated.length === 6) {
        // Auto trigger submit after short delay
        setTimeout(() => {
          submitPayment();
        }, 250);
      }
    }
  };

  const handleKeypadDelete = () => {
    setEnteredPin(prev => prev.slice(0, -1));
  };

  const submitPayment = async () => {
    setActiveStep('processing');
    try {
      const freshTxnId = `UPI-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const payloadWithFreshId: TransactionPayload = {
        ...currentTransaction,
        transaction_id: freshTxnId,
        timestamp: new Date().toISOString()
      };
      setCurrentTransaction(payloadWithFreshId);
      const result = await onExecuteFraudPipeline(payloadWithFreshId);
      setActiveStep('result');

      if (result.status === 'APPROVED') {
        playPhonePeSuccessChime();
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } else if (result.status === 'REVIEW') {
        playFraudWarningSound();
      } else {
        playCriticalAlertSound();
      }
    } catch (err) {
      console.error(err);
      setActiveStep('details');
    }
  };

  const handleResetFlow = () => {
    setEnteredPin('');
    setActiveStep('details');
  };

  const mobilePipelineNodes = [
    {
      id: 'webhook_received',
      name: 'Webhook Ingress',
      type: 'POST /fraud-detection',
      icon: Radio,
      desc: 'Ingests transaction payload and telemetry.'
    },
    {
      id: 'validate_txn',
      name: 'Payload Validation',
      type: 'Data Sanitizer',
      icon: Code,
      desc: 'Checks fields, limits, negative amounts & timestamps.'
    },
    {
      id: 'check_duplicate',
      name: 'Replay Filter',
      type: 'Duplicate Cache',
      icon: Database,
      desc: 'Blocks replayed UPI transaction hashes.'
    },
    {
      id: 'prepare_features',
      name: 'Feature Extractor',
      type: 'Telemetry Normalizer',
      icon: Layers,
      desc: 'Calculates velocity deviations, multiplier & OS risk.'
    },
    {
      id: 'fraud_rules_engine',
      name: 'Rules Engine (40%)',
      type: 'Deterministic Heuristics',
      icon: Zap,
      desc: 'Static heuristic boundary checks & penalties.'
    },
    {
      id: 'ai_fraud_analyst',
      name: 'AI Analyst Agent (60%)',
      type: 'Gemini Behavioral LLM',
      icon: Bot,
      desc: 'Complex multi-factor behavioral analysis & reasoning.'
    },
    {
      id: 'calc_final_score',
      name: 'Score Fusion Engine',
      type: 'Weighted Fusion',
      icon: Sparkles,
      desc: 'Fused Risk = (Rules × 0.4) + (AI Agent × 0.6).'
    },
    {
      id: 'risk_classification',
      name: 'Decision Router',
      type: 'Policy Switch',
      icon: ShieldAlert,
      desc: 'Routes to Approve, Review, Block, or Alert.'
    },
    {
      id: 'critical_fraud_alert',
      name: 'Incident Dispatcher',
      type: 'SOC Webhook',
      icon: BellRing,
      desc: 'Dispatches instant security telemetry on critical fraud.'
    }
  ];

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      {/* Quick Scenario Selector Bar */}
      <div className="mb-6 bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-purple-100 text-[#5f259f] p-1.5 rounded-lg">
                <Zap className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-slate-800">Choose Transaction Scenario from Dataset</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulate how TempPe's Real-Time AI Fraud Agent inspects live UPI transactions using historical data.
            </p>
          </div>

          {/* Random Transaction Action Button */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              id="btn-random-any"
              onClick={() => {
                onPickRandom('any');
                setActiveStep('details');
              }}
              disabled={isProcessing}
              className="flex items-center gap-1.5 bg-[#5f259f] hover:bg-[#4a1580] text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
              <span>🎲 Pick Any Random</span>
            </button>

            <button
              id="btn-random-normal"
              onClick={() => {
                onPickRandom('normal');
                setActiveStep('details');
              }}
              disabled={isProcessing}
              className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Normal (Low Risk)</span>
            </button>

            <button
              id="btn-random-fraud"
              onClick={() => {
                onPickRandom('fraud');
                setActiveStep('details');
              }}
              disabled={isProcessing}
              className="flex items-center gap-1 bg-red-50 hover:bg-red-100 border border-red-300 text-red-800 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
              <span>Fraudulent / Anomaly</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: TempPe Mobile Mockup on Left + Live Agent Telemetry on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Authentic TempPe App Screen */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-sm bg-slate-900 rounded-[42px] p-3 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700">
            {/* Phone Bezel Header Notch / Speaker */}
            <div className="relative bg-slate-900 h-5 w-full flex items-center justify-center">
              <div className="w-24 h-4 bg-black rounded-b-xl flex items-center justify-center">
                <div className="w-10 h-1 bg-slate-700 rounded-full"></div>
              </div>
            </div>

            {/* Phone Screen Container */}
            <div className="bg-[#f8f9fe] rounded-[32px] overflow-hidden min-h-[640px] flex flex-col relative text-slate-900 font-sans shadow-inner">
              {/* PhonePe App Header */}
              <div className="bg-[#5f259f] text-white p-4 pb-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-9 h-9 rounded-full bg-purple-400/30 border border-white/20 flex items-center justify-center font-bold text-xs text-white">
                      RV
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-xs text-white">Rahul Verma</span>
                        <span className="bg-emerald-500 w-1.5 h-1.5 rounded-full"></span>
                      </div>
                      <span className="text-[10px] text-purple-200 block">rahul.verma@ybl</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-purple-800/60 flex items-center justify-center">
                      <QrCode className="w-4 h-4 text-purple-200" />
                    </div>
                    <div className="w-8 h-8 rounded-full bg-purple-800/60 flex items-center justify-center">
                      <Bell className="w-4 h-4 text-purple-200" />
                    </div>
                  </div>
                </div>

                {/* Sub-header title */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-purple-100 font-medium">UPI Payment Gateway</span>
                  <span className="bg-emerald-400/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Shield Active
                  </span>
                </div>
              </div>

              {/* FLOW VIEW 1: Payment Details Form */}
              {activeStep === 'details' && (
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Recipient Details Card */}
                    <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-100 mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Paying To</span>
                        <span className="bg-purple-50 text-[#5f259f] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                          <UserCheck className="w-3 h-3" /> Verified UPI
                        </span>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-xl shadow-xs">
                          {currentTransaction.merchant.includes('Swiggy')
                            ? '🍔'
                            : currentTransaction.merchant.includes('Zomato')
                            ? '🍕'
                            : currentTransaction.merchant.includes('Crypto')
                            ? '🪙'
                            : currentTransaction.merchant.includes('Gift')
                            ? '🎁'
                            : currentTransaction.merchant.includes('Grocery') || currentTransaction.merchant.includes('Blinkit')
                            ? '🥦'
                            : currentTransaction.merchant.includes('Decathlon')
                            ? '🏃'
                            : '🏢'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-sm text-slate-800 truncate">
                            {currentTransaction.merchant}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono truncate">
                            {currentTransaction.merchant_category || 'Merchant UPI Account'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Amount Input Card */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 mb-4 text-center">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Enter Amount</label>
                      <div className="flex items-center justify-center gap-1 my-2">
                        <span className="text-2xl font-black text-[#5f259f]">₹</span>
                        <input
                          id="input-payment-amount"
                          type="number"
                          value={currentTransaction.amount}
                          onChange={(e) => handleAmountChange(Number(e.target.value))}
                          className="text-3xl font-black text-slate-900 w-44 text-center focus:outline-none focus:ring-0 border-b-2 border-purple-300 focus:border-[#5f259f] pb-1"
                        />
                      </div>

                      {/* Quick Amount Chips */}
                      <div className="flex items-center justify-center gap-1.5 mt-3">
                        {[100, 500, 1000, 5000].map(amt => (
                          <button
                            key={amt}
                            onClick={() => handleAmountChange(currentTransaction.amount + amt)}
                            className="bg-slate-100 hover:bg-purple-100 hover:text-[#5f259f] text-slate-700 text-[11px] font-semibold px-2 py-1 rounded-lg transition"
                          >
                            +₹{amt}
                          </button>
                        ))}
                      </div>

                      {/* Note Input */}
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <input
                          type="text"
                          placeholder="Add a note (e.g. Dinner, Gift)"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          className="w-full text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200 focus:outline-none focus:border-purple-400"
                        />
                      </div>
                    </div>

                    {/* Bank Selection */}
                    <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-100 mb-4">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Debited From</span>
                      <div className="space-y-2">
                        {USER_SAVED_ACCOUNTS.map(account => (
                          <label
                            key={account.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                              selectedBankId === account.id
                                ? 'bg-purple-50/70 border-purple-400 ring-1 ring-purple-400'
                                : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5">
                              <input
                                type="radio"
                                name="bankAccount"
                                checked={selectedBankId === account.id}
                                onChange={() => setSelectedBankId(account.id)}
                                className="accent-[#5f259f]"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-800">{account.bankName} {account.accountNumber}</p>
                                <p className="text-[10px] text-slate-500">{account.type} • Bal: ₹{account.balance.toLocaleString()}</p>
                              </div>
                            </div>
                            <span className="text-base">{account.logo}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pay CTA Button */}
                  <div className="pt-2">
                    <button
                      id="btn-proceed-to-pay"
                      onClick={() => setActiveStep('pin')}
                      className="w-full bg-[#5f259f] hover:bg-[#4d1985] text-white font-bold py-3.5 rounded-2xl text-sm shadow-md transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>PROCEED TO PAY ₹{currentTransaction.amount.toLocaleString()}</span>
                    </button>
                    <p className="text-[10px] text-center text-slate-400 mt-2 flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-500" /> Protected by PhonePe AI Fraud Shield 2.0
                    </p>
                  </div>
                </div>
              )}

              {/* FLOW VIEW 2: Authentic UPI PIN Screen */}
              {activeStep === 'pin' && (
                <div className="bg-[#1c1335] text-white flex-1 flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                      <button
                        onClick={() => setActiveStep('details')}
                        className="text-purple-300 hover:text-white"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="text-center">
                        <h4 className="text-xs font-bold text-purple-200">ENTER 6-DIGIT UPI PIN</h4>
                        <p className="text-[10px] text-purple-400">{selectedAccount.bankName} ({selectedAccount.accountNumber})</p>
                      </div>
                      <div className="w-5"></div>
                    </div>

                    {/* Amount reminder */}
                    <div className="text-center my-6">
                      <span className="text-xs text-purple-300 block">Paying {currentTransaction.merchant}</span>
                      <span className="text-3xl font-black text-white">₹{currentTransaction.amount.toLocaleString()}</span>
                    </div>

                    {/* PIN Dots Display */}
                    <div className="flex items-center justify-center space-x-3 my-6">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <div
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border transition-all ${
                            idx < enteredPin.length
                              ? 'bg-purple-400 border-purple-300 scale-110 shadow-[0_0_8px_rgba(192,132,252,0.8)]'
                              : 'bg-transparent border-purple-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Numeric Keypad */}
                  <div className="mb-2">
                    <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto text-center font-mono">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                        <button
                          key={digit}
                          onClick={() => handleKeypadPress(digit)}
                          className="bg-purple-900/40 hover:bg-purple-800/60 active:scale-90 text-xl font-bold py-3 rounded-2xl text-white transition cursor-pointer"
                        >
                          {digit}
                        </button>
                      ))}
                      <div className="py-3"></div>
                      <button
                        onClick={() => handleKeypadPress('0')}
                        className="bg-purple-900/40 hover:bg-purple-800/60 active:scale-90 text-xl font-bold py-3 rounded-2xl text-white transition cursor-pointer"
                      >
                        0
                      </button>
                      <button
                        onClick={handleKeypadDelete}
                        className="bg-purple-900/40 hover:bg-purple-800/60 active:scale-90 text-sm font-bold py-3 rounded-2xl text-purple-300 flex items-center justify-center transition cursor-pointer"
                      >
                        ⌫
                      </button>
                    </div>

                    {/* Submit check button */}
                    <button
                      id="btn-submit-pin"
                      onClick={submitPayment}
                      disabled={enteredPin.length < 4}
                      className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-30 text-white font-bold py-3 rounded-xl text-xs shadow transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>CONFIRM & EXECUTE FRAUD SHIELD</span>
                    </button>
                  </div>
                </div>
              )}

              {/* FLOW VIEW 3: Live Agent Fraud Shield Processing */}
              {activeStep === 'processing' && (
                <div className="bg-[#120826] text-white flex-1 flex flex-col items-center justify-center p-6 text-center">
                  <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
                    {/* Animated Radar Rings */}
                    <div className="absolute inset-0 rounded-full border-2 border-purple-500/40 animate-ping"></div>
                    <div className="absolute inset-2 rounded-full border border-purple-400/60 animate-spin"></div>
                    <div className="w-20 h-20 rounded-full bg-[#5f259f] flex items-center justify-center shadow-lg shadow-purple-500/50">
                      <ShieldCheck className="w-10 h-10 text-emerald-300 animate-pulse" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white mb-1">TempPe AI Fraud Shield</h3>
                  <p className="text-xs text-purple-300 mb-6">Running Real-Time n8n Workflow Agent Engine...</p>

                  <div className="w-full bg-purple-950/80 rounded-2xl p-3 border border-purple-800/60 text-left space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-purple-300">
                      <span>1. Validating Payload</span>
                      <span className="text-emerald-400 font-bold">✓ PASS</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-purple-300">
                      <span>2. Behavioral Feature Engine</span>
                      <span className="text-emerald-400 font-bold">✓ EXTRACTED</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-purple-300">
                      <span>3. Deterministic Rules (40%)</span>
                      <span className="text-amber-400 font-bold">⚡ EVALUATING</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-purple-300">
                      <span>4. AI Fraud Analyst Agent (60%)</span>
                      <span className="text-purple-300 font-bold animate-pulse">🤖 REASONING</span>
                    </div>
                  </div>
                </div>
              )}

              {/* FLOW VIEW 4: Fraud Detection Outcome Screen */}
              {activeStep === 'result' && lastResult && (
                <div className="flex-1 flex flex-col justify-between p-4 bg-white">
                  <div>
                    {/* Status Header Banner */}
                    {lastResult.status === 'APPROVED' && (
                      <div className="text-center pt-3 pb-4">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-400 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-md">
                          <CheckCircle2 className="w-10 h-10" />
                        </div>
                        <h3 className="text-lg font-black text-slate-900">Payment Successful</h3>
                        <p className="text-xs text-slate-500 font-medium">₹{lastResult.transaction.amount.toLocaleString()} paid to {lastResult.transaction.merchant}</p>
                        <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200 mt-2">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> Fraud Risk: LOW ({lastResult.risk_score}/100)
                        </div>
                      </div>
                    )}

                    {lastResult.status === 'REVIEW' && (
                      <div className="text-center pt-3 pb-4">
                        <div className="w-16 h-16 rounded-full bg-amber-100 border-2 border-amber-400 text-amber-600 flex items-center justify-center mx-auto mb-3 shadow-md">
                          <AlertTriangle className="w-10 h-10" />
                        </div>
                        <h3 className="text-lg font-black text-slate-900">Payment Under Review</h3>
                        <p className="text-xs text-amber-700 font-medium">Step-up Authentication / KYC required</p>
                        <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-amber-200 mt-2">
                          <AlertTriangle className="w-3 h-3 text-amber-600" /> Risk Score: MEDIUM ({lastResult.risk_score}/100)
                        </div>
                      </div>
                    )}

                    {lastResult.status === 'BLOCKED' && (
                      <div className="text-center pt-3 pb-4">
                        <div className="w-16 h-16 rounded-full bg-red-100 border-2 border-red-400 text-red-600 flex items-center justify-center mx-auto mb-3 shadow-md">
                          <ShieldAlert className="w-10 h-10" />
                        </div>
                        <h3 className="text-lg font-black text-slate-900">
                          {lastResult.risk_level === 'CRITICAL' ? 'Critical Fraud Alert' : 'Payment Declined by Fraud Shield'}
                        </h3>
                        <p className="text-xs text-red-600 font-medium">Transaction halted to protect your bank account</p>
                        <div className="inline-flex items-center gap-1 bg-red-50 text-red-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-red-200 mt-2">
                          <XCircle className="w-3 h-3 text-red-600" /> Decision: {lastResult.decision} ({lastResult.risk_score}/100)
                        </div>
                      </div>
                    )}

                    {/* Receipt & Fraud Reasoning Details */}
                    <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Transaction ID</span>
                        <span className="font-mono font-bold text-slate-800 text-[11px]">{lastResult.transaction_id}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>UPI Ref (UTR)</span>
                        <span className="font-mono text-slate-700 text-[11px]">428901{Math.floor(100000 + Math.random() * 900000)}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Paid From</span>
                        <span className="font-medium text-slate-800">{selectedAccount.bankName}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Processing Time</span>
                        <span className="font-mono text-slate-700">{lastResult.processing_time_ms} ms</span>
                      </div>

                      {/* Explanation box */}
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          Shield Analysis Reason:
                        </span>
                        <p className="text-[11px] text-slate-700 leading-relaxed font-sans bg-white p-2 rounded-xl border border-slate-200">
                          {lastResult.fraud_explanation}
                        </p>
                      </div>

                      {/* Critical alert banner if dispatched */}
                      {lastResult.alert_required && (
                        <div className="bg-red-900/10 border border-red-300 rounded-xl p-2 text-red-800 text-[11px]">
                          <span className="font-bold flex items-center gap-1">
                            🚨 SOC Webhook Dispatched
                          </span>
                          <span className="text-[10px] text-red-700 block mt-0.5">
                            Automated incident payload sent to security operations channel.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-3">
                    <button
                      onClick={handleResetFlow}
                      className="w-full bg-[#5f259f] hover:bg-[#4d1985] text-white font-bold py-3 rounded-xl text-xs shadow transition cursor-pointer"
                    >
                      Make Another Transaction
                    </button>
                    <button
                      onClick={() => setActiveStep('graph')}
                      className="w-full bg-purple-50 hover:bg-purple-100 text-[#5f259f] font-semibold py-2.5 rounded-xl text-xs border border-purple-200 transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Inspect Agent Pipeline Graph</span>
                    </button>
                  </div>
                </div>
              )}

              {/* FLOW VIEW 5: In-Mobile Agent Pipeline Graph */}
              {activeStep === 'graph' && (
                <div className="flex-1 flex flex-col justify-between bg-slate-900 text-white p-3.5 overflow-y-auto max-h-[640px]">
                  <div>
                    {/* Header with Back button */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <button
                        onClick={() => lastResult ? setActiveStep('result') : setActiveStep('details')}
                        className="flex items-center gap-1 text-slate-400 hover:text-white text-xs font-semibold py-1 px-2 rounded-lg bg-slate-800/80 transition"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>
                      <div className="text-right">
                        <div className="text-xs font-bold text-purple-300 flex items-center gap-1 justify-end">
                          <Bot className="w-3.5 h-3.5 text-purple-400" />
                          <span>Agent Pipeline</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {lastResult ? `${lastResult.processing_time_ms}ms • ${lastResult.decision}` : 'Interactive Graph'}
                        </div>
                      </div>
                    </div>

                    {/* Summary Badge */}
                    {lastResult && (
                      <div className={`mt-3 p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                        lastResult.status === 'APPROVED'
                          ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                          : lastResult.status === 'REVIEW'
                          ? 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                          : 'bg-red-950/40 border-red-800/60 text-red-300'
                      }`}>
                        <div className="flex items-center gap-2">
                          {lastResult.status === 'APPROVED' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          {lastResult.status === 'REVIEW' && <AlertTriangle className="w-4 h-4 text-amber-400" />}
                          {lastResult.status === 'BLOCKED' && <ShieldAlert className="w-4 h-4 text-red-400" />}
                          <div>
                            <div className="font-bold text-[11px] leading-tight">Verdict: {lastResult.decision}</div>
                            <div className="text-[9px] opacity-80">Risk: {lastResult.risk_score}/100 ({lastResult.risk_level})</div>
                          </div>
                        </div>
                        <div className="text-right font-mono text-[10px] bg-black/40 px-2 py-0.5 rounded">
                          Rules: {lastResult.rule_score ?? lastResult.rule_result?.rule_score ?? 0} | AI: {lastResult.ai_risk_score ?? lastResult.ai_result?.ai_risk_score ?? 0}
                        </div>
                      </div>
                    )}

                    {/* Pipeline Sequential Nodes Flow */}
                    <div className="mt-3 space-y-2">
                      <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Execution Pipeline Nodes (Click to Inspect)
                      </div>
                      
                      {mobilePipelineNodes.map((node, idx) => {
                        const Icon = node.icon;
                        const isSelected = selectedMobileNodeId === node.id;
                        let statusColor = 'text-emerald-400 border-emerald-500/40 bg-slate-800/80';
                        if (node.id === 'ai_fraud_analyst') statusColor = 'text-purple-400 border-purple-500/50 bg-purple-950/20';
                        if (node.id === 'fraud_rules_engine') statusColor = 'text-blue-400 border-blue-500/50 bg-blue-950/20';
                        if (node.id === 'risk_classification' && lastResult?.status === 'BLOCKED') statusColor = 'text-red-400 border-red-500/50 bg-red-950/20';

                        return (
                          <div key={node.id} className="relative">
                            {idx > 0 && (
                              <div className="w-0.5 h-2 bg-slate-700 mx-auto -my-0.5"></div>
                            )}
                            <button
                              onClick={() => setSelectedMobileNodeId(node.id)}
                              className={`w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between ${
                                isSelected
                                  ? 'bg-purple-900/40 border-purple-400 ring-1 ring-purple-400/50'
                                  : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <div className={`p-1.5 rounded-lg bg-slate-900 ${statusColor}`}>
                                  <Icon className="w-3.5 h-3.5" />
                                </div>
                                <div>
                                  <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                                    <span>{node.name}</span>
                                    {node.id === 'ai_fraud_analyst' && (
                                      <span className="text-[8px] bg-purple-500 text-white font-bold px-1 rounded">GEMINI</span>
                                    )}
                                  </div>
                                  <div className="text-[9px] text-slate-400">{node.type}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                                <Check className="w-3 h-3 text-emerald-400" />
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Selected Node Details Box */}
                    {selectedMobileNodeId && (
                      <div className="mt-3 bg-slate-800/90 rounded-xl p-2.5 border border-purple-500/30 text-xs">
                        {(() => {
                          const node = mobilePipelineNodes.find(n => n.id === selectedMobileNodeId);
                          if (!node) return null;
                          const NodeIcon = node.icon;
                          const ruleFlags = lastResult?.rule_result?.rule_flags || (lastResult?.reasons?.filter(r => r.includes(':') || r.includes('FLAG') || r.includes('SPIKE')) ?? []);
                          const ruleScore = lastResult?.rule_score ?? lastResult?.rule_result?.rule_score ?? 0;
                          const aiScore = lastResult?.ai_risk_score ?? lastResult?.ai_result?.ai_risk_score ?? 0;
                          
                          return (
                            <div>
                              <div className="flex items-center justify-between pb-1.5 border-b border-slate-700">
                                <div className="flex items-center gap-1.5">
                                  <NodeIcon className="w-3.5 h-3.5 text-purple-400" />
                                  <span className="font-bold text-white text-[11px]">{node.name}</span>
                                </div>
                                <span className="text-[9px] font-mono text-purple-300 bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-800">
                                  Status: 200 OK
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-300 mt-1.5 leading-relaxed">
                                {node.desc}
                              </p>

                              {/* Dynamic telemetry inspect data */}
                              {lastResult && node.id === 'ai_fraud_analyst' && (
                                <div className="mt-2 pt-2 border-t border-slate-700/60 text-[10px] space-y-1">
                                  <div className="text-purple-300 font-bold">Gemini Agent Reasoning:</div>
                                  <div className="text-slate-300 bg-slate-900/80 p-1.5 rounded border border-slate-700 font-mono text-[9px] max-h-24 overflow-y-auto leading-relaxed">
                                    {lastResult.fraud_explanation}
                                  </div>
                                </div>
                              )}

                              {lastResult && node.id === 'fraud_rules_engine' && (
                                <div className="mt-2 pt-2 border-t border-slate-700/60 text-[10px] space-y-1">
                                  <div className="text-blue-300 font-bold">Triggered Rule Flags:</div>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {ruleFlags.length > 0 ? (
                                      ruleFlags.map(rule => (
                                        <span key={rule} className="bg-red-950 text-red-300 border border-red-800 px-1.5 py-0.5 rounded text-[8px] font-mono">
                                          {rule}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-emerald-400 text-[9px]">No high-risk rule violations detected</span>
                                    )}
                                  </div>
                                </div>
                              )}

                              {lastResult && node.id === 'calc_final_score' && (
                                <div className="mt-2 pt-2 border-t border-slate-700/60 text-[10px]">
                                  <div className="text-emerald-300 font-bold mb-1">Fused Formula:</div>
                                  <div className="font-mono text-[9px] bg-slate-900 p-1.5 rounded border border-slate-700 text-slate-300">
                                    ({ruleScore} × 0.40) + ({aiScore} × 0.60) = <strong className="text-white">{lastResult.risk_score} / 100</strong>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Actions Footer inside Mobile */}
                  <div className="space-y-2 pt-3 border-t border-slate-800 mt-3">
                    <button
                      onClick={handleResetFlow}
                      className="w-full bg-[#5f259f] hover:bg-[#4d1985] text-white font-bold py-2.5 rounded-xl text-xs shadow transition cursor-pointer"
                    >
                      Make Another Transaction
                    </button>
                    <button
                      onClick={onViewWorkflowTab}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2 rounded-xl text-[11px] border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1"
                    >
                      <span>Open Fullscreen Workflow Studio</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Agent Telemetry & Score Fusion Matrix */}
        <div className="lg:col-span-6 space-y-6">
          {/* Real-Time Agent Risk Score Fusion Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#5f259f] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Real-Time Risk Fusion Engine</h3>
                  <p className="text-xs text-slate-500">40% Deterministic Rules + 60% AI Fraud Analyst</p>
                </div>
              </div>

              {lastResult && (
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  lastResult.risk_level === 'LOW'
                    ? 'bg-emerald-100 text-emerald-800'
                    : lastResult.risk_level === 'MEDIUM'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {lastResult.decision} ({lastResult.risk_level})
                </span>
              )}
            </div>

            {/* Score Gauges Grid */}
            <div className="grid grid-cols-3 gap-3 my-4">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Rule Score (40%)</span>
                <p className="text-2xl font-black text-slate-800 mt-1">
                  {lastResult ? lastResult.rule_score : 0}
                  <span className="text-xs text-slate-400 font-normal">/100</span>
                </p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full transition-all"
                    style={{ width: `${lastResult ? lastResult.rule_score : 0}%` }}
                  />
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">AI Agent Score (60%)</span>
                <p className="text-2xl font-black text-[#5f259f] mt-1">
                  {lastResult ? lastResult.ai_risk_score : 0}
                  <span className="text-xs text-slate-400 font-normal">/100</span>
                </p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-[#5f259f] h-full transition-all"
                    style={{ width: `${lastResult ? lastResult.ai_risk_score : 0}%` }}
                  />
                </div>
              </div>

              <div className={`rounded-xl p-3 border text-center ${
                lastResult && lastResult.risk_score > 60
                  ? 'bg-red-50 border-red-200'
                  : lastResult && lastResult.risk_score > 30
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-emerald-50 border-emerald-200'
              }`}>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Final Risk Score</span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  {lastResult ? lastResult.risk_score : 0}
                  <span className="text-xs text-slate-400 font-normal">/100</span>
                </p>
                <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      lastResult && lastResult.risk_score > 60
                        ? 'bg-red-600'
                        : lastResult && lastResult.risk_score > 30
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${lastResult ? lastResult.risk_score : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Extracted Behavioral Features List */}
            {lastResult && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-700 block mb-2">Detected Risk Signals & Features</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between">
                    <span className="text-slate-500">Amount Multiplier:</span>
                    <span className="font-bold text-slate-800">{lastResult.features.amount_multiplier}x avg</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between">
                    <span className="text-slate-500">Device Risk:</span>
                    <span className={`font-bold ${lastResult.features.device_risk ? 'text-red-600' : 'text-emerald-600'}`}>
                      {lastResult.features.device_risk ? 'FLAGGED' : 'NORMAL'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between">
                    <span className="text-slate-500">Location Risk:</span>
                    <span className={`font-bold ${lastResult.features.location_risk ? 'text-red-600' : 'text-emerald-600'}`}>
                      {lastResult.features.location_risk ? 'ANOMALY' : 'VERIFIED'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between">
                    <span className="text-slate-500">Payment Vehicle:</span>
                    <span className="font-bold text-slate-800">{lastResult.transaction.payment_method}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Dataset Row Telemetry Details */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                  <Info className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm text-slate-800">Current Transaction Telemetry (Dataset Mapped)</h3>
              </div>
              <span className="text-xs font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {currentTransaction.raw_features?.id || 'Custom Entry'}
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Columns mapped directly from the uploaded spreadsheet dataset format:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Customer Age</span>
                <span className="font-bold text-slate-800">{currentTransaction.raw_features?.customer_age ?? 32} yrs</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Credit Risk Score</span>
                <span className="font-bold text-slate-800">{currentTransaction.raw_features?.credit_risk_score ?? 113}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Device OS</span>
                <span className="font-bold text-slate-800 uppercase font-mono">{currentTransaction.device.device_os}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Velocity (6h)</span>
                <span className="font-bold text-slate-800">{currentTransaction.raw_features?.velocity_6h ?? 6711.5}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Foreign Request</span>
                <span className={`font-bold ${currentTransaction.foreign_request ? 'text-red-600' : 'text-emerald-600'}`}>
                  {currentTransaction.foreign_request ? 'YES (1)' : 'NO (0)'}
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Bank Months</span>
                <span className="font-bold text-slate-800">{currentTransaction.raw_features?.bank_months_count ?? 12} mo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
