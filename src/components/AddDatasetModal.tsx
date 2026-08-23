import React, { useState } from 'react';
import { X, Plus, Sparkles, Check, Database } from 'lucide-react';
import { DatasetRecord, DeviceOS, PaymentType } from '../types';

interface AddDatasetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddRecord: (record: DatasetRecord) => void;
}

export const AddDatasetModal: React.FC<AddDatasetModalProps> = ({
  isOpen,
  onClose,
  onAddRecord
}) => {
  const [formData, setFormData] = useState<Partial<DatasetRecord>>({
    customer_age: 28,
    employment_status: 'CA',
    credit_risk_score: 95,
    housing_status: 'BC',
    current_address_months_count: 24,
    bank_months_count: 12,
    device_os: 'windows',
    velocity_6h: 5800.5,
    velocity_24h: 5200.0,
    velocity_4w: 6100.0,
    zip_count_4w: 1500,
    proposed_credit_limit: 1500.0,
    foreign_request: 0,
    email_is_free: 1,
    phone_home_valid: 0,
    phone_mobile_valid: 1,
    has_other_cards: 0,
    device_fraud_count: 0,
    session_length_in_minutes: 5.5,
    device_distinct_emails_8w: 1,
    keep_alive_session: 1,
    payment_type: 'AA',
    days_since_request: 0.012,
    intended_balcon_amount: 10.5,
    bank_branch_count_8w: 10,
    date_of_birth_distinct_emails_4w: 12,
    month: 0,
    source: 'INTERNET',
    // PhonePe UI helpers
    sender_name: 'Custom User',
    sender_upi: 'custom.user@ybl',
    recipient_name: 'Custom Supermarket',
    recipient_upi: 'custom.merchant@icici',
    recipient_category: 'Retail & Shopping',
    amount_inr: 1200
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: DatasetRecord = {
      id: `TXN-DS-${Date.now().toString(36).toUpperCase()}`,
      current_address_months_count: Number(formData.current_address_months_count) || 12,
      customer_age: Number(formData.customer_age) || 30,
      days_since_request: Number(formData.days_since_request) || 0.01,
      intended_balcon_amount: Number(formData.intended_balcon_amount) || 0,
      payment_type: (formData.payment_type || 'AA') as PaymentType,
      zip_count_4w: Number(formData.zip_count_4w) || 1500,
      velocity_6h: Number(formData.velocity_6h) || 5000,
      velocity_24h: Number(formData.velocity_24h) || 5000,
      velocity_4w: Number(formData.velocity_4w) || 5000,
      bank_branch_count_8w: Number(formData.bank_branch_count_8w) || 5,
      date_of_birth_distinct_emails_4w: Number(formData.date_of_birth_distinct_emails_4w) || 10,
      employment_status: formData.employment_status || 'CA',
      credit_risk_score: Number(formData.credit_risk_score) || 100,
      email_is_free: Number(formData.email_is_free) || 1,
      housing_status: formData.housing_status || 'BC',
      phone_home_valid: Number(formData.phone_home_valid) || 0,
      phone_mobile_valid: Number(formData.phone_mobile_valid) || 1,
      bank_months_count: Number(formData.bank_months_count) || 12,
      has_other_cards: Number(formData.has_other_cards) || 0,
      proposed_credit_limit: Number(formData.proposed_credit_limit) || 1000,
      foreign_request: Number(formData.foreign_request) || 0,
      source: 'INTERNET',
      session_length_in_minutes: Number(formData.session_length_in_minutes) || 5.0,
      device_os: (formData.device_os || 'windows') as DeviceOS,
      keep_alive_session: Number(formData.keep_alive_session) || 1,
      device_distinct_emails_8w: Number(formData.device_distinct_emails_8w) || 1,
      device_fraud_count: Number(formData.device_fraud_count) || 0,
      month: 0,
      sender_name: formData.sender_name || 'UPI Customer',
      sender_upi: formData.sender_upi || 'customer@ybl',
      recipient_name: formData.recipient_name || 'Retail Merchant',
      recipient_upi: formData.recipient_upi || 'merchant@upi',
      recipient_category: formData.recipient_category || 'Retail',
      amount_inr: Number(formData.amount_inr) || 1000
    };

    onAddRecord(newRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-purple-100 text-[#5f259f] rounded-xl">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Add New Record to Dataset</h3>
              <p className="text-xs text-slate-500">Columns conform to the historical transaction dataset schema.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Customer Age</label>
              <input
                type="number"
                value={formData.customer_age}
                onChange={e => setFormData({ ...formData, customer_age: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                required
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Employment Status</label>
              <select
                value={formData.employment_status}
                onChange={e => setFormData({ ...formData, employment_status: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              >
                <option value="CA">CA (Salaried)</option>
                <option value="CF">CF (Self-Employed)</option>
                <option value="CB">CB (Contract / Freelance)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Credit Risk Score</label>
              <input
                type="number"
                value={formData.credit_risk_score}
                onChange={e => setFormData({ ...formData, credit_risk_score: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Device OS</label>
              <select
                value={formData.device_os}
                onChange={e => setFormData({ ...formData, device_os: e.target.value as DeviceOS })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              >
                <option value="windows">windows</option>
                <option value="linux">linux</option>
                <option value="macintosh">macintosh</option>
                <option value="other">other</option>
                <option value="x11">x11</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Velocity (6h)</label>
              <input
                type="number"
                step="0.1"
                value={formData.velocity_6h}
                onChange={e => setFormData({ ...formData, velocity_6h: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Foreign Request (0/1)</label>
              <select
                value={formData.foreign_request}
                onChange={e => setFormData({ ...formData, foreign_request: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              >
                <option value={0}>0 - Domestic</option>
                <option value={1}>1 - Foreign / Cross-border</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Bank Months Count</label>
              <input
                type="number"
                value={formData.bank_months_count}
                onChange={e => setFormData({ ...formData, bank_months_count: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Device Fraud Count</label>
              <input
                type="number"
                value={formData.device_fraud_count}
                onChange={e => setFormData({ ...formData, device_fraud_count: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Proposed Credit Limit</label>
              <input
                type="number"
                value={formData.proposed_credit_limit}
                onChange={e => setFormData({ ...formData, proposed_credit_limit: Number(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          {/* PhonePe Merchant Details */}
          <div className="pt-3 border-t border-slate-100">
            <span className="font-bold text-slate-700 block mb-2">PhonePe Payment Details</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Recipient Merchant Name</label>
                <input
                  type="text"
                  value={formData.recipient_name}
                  onChange={e => setFormData({ ...formData, recipient_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Payment Amount (₹ INR)</label>
                <input
                  type="number"
                  value={formData.amount_inr}
                  onChange={e => setFormData({ ...formData, amount_inr: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-bold"
                  required
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-[#5f259f] hover:bg-[#4a1580] text-white font-bold px-5 py-2 rounded-xl shadow transition cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Add Record</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
