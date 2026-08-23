export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'CRYPTO' | 'GIFT_CARD' | 'WIRE_TRANSFER' | 'WALLET';

export type DeviceOS = 'windows' | 'linux' | 'other' | 'macintosh' | 'x11' | 'android' | 'ios';

export type PaymentType = 'AA' | 'AB' | 'AC' | 'AD' | 'AE' | 'BA' | 'BB' | 'BC';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Decision = 'APPROVE' | 'REVIEW' | 'BLOCK' | 'ALERT';

export type TransactionStatus = 'APPROVED' | 'REVIEW' | 'BLOCKED' | 'REJECTED' | 'DUPLICATE';

export interface DatasetRecord {
  id: string;
  current_address_months_count: number;
  customer_age: number;
  days_since_request: number;
  intended_balcon_amount: number;
  payment_type: PaymentType;
  zip_count_4w: number;
  velocity_6h: number;
  velocity_24h: number;
  velocity_4w: number;
  bank_branch_count_8w: number;
  date_of_birth_distinct_emails_4w: number;
  employment_status: string; // 'CA' | 'CF' | 'CB'
  credit_risk_score: number;
  email_is_free: number; // 0 or 1
  housing_status: string; // 'BA' | 'BB' | 'BC' | 'BD' | 'BE'
  phone_home_valid: number; // 0 or 1
  phone_mobile_valid: number; // 0 or 1
  bank_months_count: number;
  has_other_cards: number; // 0 or 1
  proposed_credit_limit: number;
  foreign_request: number; // 0 or 1
  source: string; // 'INTERNET'
  session_length_in_minutes: number;
  device_os: DeviceOS;
  keep_alive_session: number; // 0 or 1
  device_distinct_emails_8w: number;
  device_fraud_count: number;
  month: number;
  // Associated PhonePe contextual fields
  sender_name?: string;
  sender_upi?: string;
  sender_bank?: string;
  recipient_name?: string;
  recipient_upi?: string;
  recipient_category?: string;
  amount_inr?: number;
}

export interface TransactionPayload {
  transaction_id: string;
  user_id: string;
  amount: number;
  currency: string;
  merchant: string;
  merchant_category?: string;
  timestamp: string;
  location: {
    city?: string;
    state?: string;
    country?: string;
    ip?: string;
    is_usual?: boolean;
    unusual_location?: boolean;
  };
  device: {
    device_id?: string;
    device_os?: DeviceOS;
    new_device?: boolean;
    is_known?: boolean;
    session_length_minutes?: number;
    distinct_emails?: number;
  };
  payment_method: PaymentMethod;
  previous_average_amount: number;
  previous_transaction_count: number;
  account_age_days: number;
  high_frequency?: boolean;
  foreign_request?: boolean;
  // Raw dataset features
  dataset_record_id?: string;
  raw_features?: Partial<DatasetRecord>;
}

export interface PreparedFeatures {
  amount_deviation: number;
  amount_multiplier: number;
  high_amount: boolean;
  extreme_amount: boolean;
  new_account: boolean;
  account_age_risk: boolean;
  suspicious_frequency: boolean;
  transaction_frequency_risk: boolean;
  device_risk: boolean;
  location_risk: boolean;
  payment_method_risk: boolean;
  foreign_risk?: boolean;
  velocity_spike?: boolean;
}

export interface RuleResult {
  rule_score: number;
  rule_flags: string[];
  rule_reasons: string[];
}

export interface AIResult {
  ai_risk_score: number;
  risk_level: RiskLevel;
  fraud_probability: number;
  decision: Decision;
  reasons: string[];
  detected_patterns: string[];
  recommended_action: string;
  reasoning_summary?: string;
}

export interface FraudAnalysisResponse {
  transaction_id: string;
  status: TransactionStatus;
  decision: Decision;
  risk_level: RiskLevel;
  risk_score: number;
  rule_score: number;
  ai_risk_score: number;
  fraud_probability: number | null;
  reasons: string[];
  fraud_explanation: string;
  detected_patterns: string[];
  recommended_action: string;
  alert_required?: boolean;
  alert_message?: string;
  processing_time_ms: number;
  features: PreparedFeatures;
  rule_result: RuleResult;
  ai_result: AIResult;
  ai_failed?: boolean;
  pipeline_steps: PipelineStepLog[];
  transaction: TransactionPayload;
  timestamp: string;
}

export interface PipelineStepLog {
  node_id: string;
  node_name: string;
  status: 'completed' | 'failed' | 'skipped' | 'running';
  execution_time_ms: number;
  input: Record<string, any>;
  output: Record<string, any>;
  description: string;
}
