import {
  TransactionPayload,
  PreparedFeatures,
  RuleResult,
  AIResult,
  FraudAnalysisResponse,
  PipelineStepLog,
  RiskLevel,
  Decision,
  TransactionStatus
} from '../types';

// In-memory processed transaction cache to test duplicate check node
const PROCESSED_TXN_IDS = new Set<string>();

export function extractTransactionFromDataset(record: any): TransactionPayload {
  const isHighRisk = (record.foreign_request === 1) ||
    (record.device_fraud_count > 0) ||
    (record.credit_risk_score < 40 && record.credit_risk_score !== -99) ||
    (record.intended_balcon_amount > 35 && record.velocity_6h > 10000);

  const prevAvg = record.amount_inr
    ? isHighRisk ? Math.max(100, Math.round(record.amount_inr / 12)) : Math.round(record.amount_inr * 0.9)
    : 800;

  const amount = record.amount_inr || (isHighRisk ? 68000 : 750);
  const accountAgeDays = (record.bank_months_count > 0 ? record.bank_months_count * 30 : 4);
  const prevCount = record.bank_months_count > 5 ? 45 : (record.bank_months_count === 1 ? 3 : 0);

  const isCrypto = record.recipient_category?.includes('Crypto') || record.foreign_request === 1;
  const isGiftCard = record.recipient_category?.includes('Voucher') || record.recipient_name?.includes('GiftCards');

  const paymentMethod = isCrypto ? 'CRYPTO' : (isGiftCard ? 'GIFT_CARD' : 'UPI');

  const unusualLoc = record.foreign_request === 1 || record.velocity_6h > 12000;
  const deviceRisk = (record.device_os === 'other' && record.device_fraud_count > 0) ||
    (record.keep_alive_session === 0 && record.session_length_in_minutes < 2.5 && isHighRisk);

  const entropy = Math.random().toString(36).substring(2, 6).toUpperCase();
  return {
    transaction_id: `UPI-${Date.now().toString(36).toUpperCase()}-${entropy}-${Math.floor(100 + Math.random() * 900)}`,
    user_id: `USR-${record.customer_age || 32}-${record.employment_status || 'CA'}-${Math.abs(record.credit_risk_score || 100)}`,
    amount: amount,
    currency: 'INR',
    merchant: record.recipient_name || 'Swiggy Online',
    merchant_category: record.recipient_category || 'Food & Dining',
    timestamp: new Date().toISOString(),
    location: {
      city: unusualLoc ? 'Offshore Gateway (Proxy)' : 'Bengaluru',
      state: unusualLoc ? 'International' : 'Karnataka',
      country: unusualLoc ? 'KY (Cayman Islands)' : 'India',
      ip: unusualLoc ? '185.220.101.44' : '103.24.12.89',
      is_usual: !unusualLoc,
      unusual_location: unusualLoc
    },
    device: {
      device_id: `DEV-${record.device_os || 'android'}-${Math.floor(100000 + Math.random() * 900000)}`,
      device_os: record.device_os || 'android',
      new_device: deviceRisk || record.session_length_in_minutes < 3,
      is_known: !deviceRisk,
      session_length_minutes: record.session_length_in_minutes || 5.2,
      distinct_emails: record.device_distinct_emails_8w || 1
    },
    payment_method: paymentMethod,
    previous_average_amount: prevAvg,
    previous_transaction_count: prevCount,
    account_age_days: accountAgeDays,
    high_frequency: record.velocity_6h > 10000 || record.zip_count_4w > 3000,
    foreign_request: record.foreign_request === 1,
    dataset_record_id: record.id,
    raw_features: record
  };
}

export function executeFraudDetectionPipeline(
  t: TransactionPayload,
  customAiOverride?: Partial<AIResult>
): FraudAnalysisResponse {
  const steps: PipelineStepLog[] = [];
  const startTotal = Date.now();

  // 1. Webhook - Payment Received
  steps.push({
    node_id: 'webhook_received',
    node_name: 'Webhook - Payment Received',
    status: 'completed',
    execution_time_ms: 2,
    input: { body: t },
    output: { received_at: t.timestamp, payload_bytes: JSON.stringify(t).length },
    description: 'Transaction webhook captured from PhonePe UPI Payment Gateway.'
  });

  // 2. Validate Transaction
  const missing: string[] = [];
  const required = ['transaction_id', 'user_id', 'amount', 'currency', 'merchant', 'timestamp', 'location', 'device', 'payment_method'];
  for (const f of required) {
    const v = (t as any)[f];
    if (v === undefined || v === null || v === '') missing.push(f);
  }

  let isValid = missing.length === 0;
  const validationErrors: string[] = [];
  if (missing.length) validationErrors.push('Missing required fields: ' + missing.join(', '));
  if (isNaN(t.amount) || t.amount < 0) {
    isValid = false;
    validationErrors.push('Invalid or negative amount');
  }

  steps.push({
    node_id: 'validate_txn',
    node_name: 'Validate Transaction',
    status: isValid ? 'completed' : 'failed',
    execution_time_ms: 3,
    input: { transaction: t },
    output: { valid: isValid, errors: validationErrors, error_message: validationErrors.join('; ') || 'OK' },
    description: isValid ? 'Transaction schema & parameters validated successfully.' : 'Validation check rejected transaction.'
  });

  if (!isValid) {
    return {
      transaction_id: t.transaction_id,
      status: 'REJECTED',
      decision: 'BLOCK',
      risk_level: 'CRITICAL',
      risk_score: 100,
      rule_score: 100,
      ai_risk_score: 100,
      fraud_probability: 1.0,
      reasons: validationErrors,
      fraud_explanation: `Validation failed: ${validationErrors.join(', ')}`,
      detected_patterns: ['MALFORMED_PAYLOAD'],
      recommended_action: 'Drop request and audit gateway client',
      processing_time_ms: Date.now() - startTotal,
      features: {} as any,
      rule_result: { rule_score: 100, rule_flags: ['VALIDATION_ERROR'], rule_reasons: validationErrors },
      ai_result: {
        ai_risk_score: 100,
        risk_level: 'CRITICAL',
        fraud_probability: 1.0,
        decision: 'BLOCK',
        reasons: validationErrors,
        detected_patterns: ['MALFORMED_PAYLOAD'],
        recommended_action: 'Reject immediately'
      },
      pipeline_steps: steps,
      transaction: t,
      timestamp: new Date().toISOString()
    };
  }

  // 3. Duplicate Check
  const isDuplicate = PROCESSED_TXN_IDS.has(t.transaction_id);
  steps.push({
    node_id: 'check_duplicate',
    node_name: 'Check Duplicate (DataTable)',
    status: 'completed',
    execution_time_ms: 4,
    input: { transaction_id: t.transaction_id },
    output: { is_duplicate: isDuplicate },
    description: isDuplicate ? 'Duplicate transaction ID detected in cache / ledger.' : 'Transaction ID is fresh and unique.'
  });

  PROCESSED_TXN_IDS.add(t.transaction_id);

  // 4. Prepare Features
  const amount = Number(t.amount) || 0;
  const prevAvg = Number(t.previous_average_amount) || 0;
  const prevCount = Number(t.previous_transaction_count) || 0;
  const accountAge = Number(t.account_age_days);
  const device = t.device || {};
  const location = t.location || {};
  const method = String(t.payment_method || '').toUpperCase();

  const multiplier = prevAvg > 0 ? Math.round((amount / prevAvg) * 100) / 100 : (amount > 0 ? 999 : 0);
  const deviation = amount - prevAvg;

  const deviceRisk = device.new_device === true || device.is_known === false || !device.device_id || (t.raw_features?.device_fraud_count || 0) > 0;
  const locationRisk = location.unusual_location === true || location.is_usual === false || t.foreign_request === true;
  const highFrequency = t.high_frequency === true || prevCount >= 50;
  const HIGH_RISK_METHODS = ['CRYPTO', 'GIFT_CARD', 'WIRE', 'WIRE_TRANSFER'];
  const paymentMethodRisk = HIGH_RISK_METHODS.includes(method);
  const velocitySpike = (t.raw_features?.velocity_6h || 0) > 11000;

  const features: PreparedFeatures = {
    amount_deviation: deviation,
    amount_multiplier: multiplier,
    high_amount: multiplier >= 5,
    extreme_amount: multiplier >= 10,
    new_account: !isNaN(accountAge) && accountAge < 7,
    account_age_risk: isNaN(accountAge) ? true : accountAge < 30,
    suspicious_frequency: highFrequency,
    transaction_frequency_risk: prevCount >= 20,
    device_risk: deviceRisk,
    location_risk: locationRisk,
    payment_method_risk: paymentMethodRisk,
    foreign_risk: t.foreign_request === true,
    velocity_spike: velocitySpike
  };

  steps.push({
    node_id: 'prepare_features',
    node_name: 'Prepare Features',
    status: 'completed',
    execution_time_ms: 5,
    input: { transaction: t },
    output: { features },
    description: `Extracted behavioral vectors: multiplier=${multiplier}x, device_risk=${deviceRisk}, loc_risk=${locationRisk}`
  });

  // 5. Fraud Rules Engine (Deterministic Score)
  let ruleScore = 0;
  const flags: string[] = [];
  const reasons: string[] = [];

  if (features.high_amount) {
    ruleScore += 20;
    flags.push('HIGH_AMOUNT');
    reasons.push(`Unusually high transaction amount (${features.amount_multiplier}x historical average)`);
  }
  if (features.extreme_amount) {
    ruleScore += 25;
    flags.push('EXTREME_AMOUNT');
    reasons.push('Extremely abnormal transaction amount spike (>10x avg)');
  }
  if (features.new_account) {
    ruleScore += 20;
    flags.push('NEW_ACCOUNT');
    reasons.push(`New account risk (${accountAge} days active)`);
  }
  if (features.suspicious_frequency) {
    ruleScore += 15;
    flags.push('HIGH_FREQUENCY');
    reasons.push('High transaction frequency and velocity spike detected');
  }
  if (features.device_risk) {
    ruleScore += 20;
    flags.push('DEVICE_RISK');
    reasons.push('New unrecognized device or hardware fingerprint anomaly');
  }
  if (features.location_risk) {
    ruleScore += 20;
    flags.push('LOCATION_ANOMALY');
    reasons.push('Geographic location mismatch or foreign offshore IP routing');
  }
  if (features.payment_method_risk) {
    ruleScore += 10;
    flags.push('PAYMENT_METHOD_RISK');
    reasons.push(`High-risk payment vehicle utilized (${method})`);
  }

  // Combination boost
  if (flags.length >= 3) {
    ruleScore += 10;
    flags.push('COMBO_BOOST');
    reasons.push('Compound multi-vector risk correlation detected (+10 boost)');
  }
  if (ruleScore > 100) ruleScore = 100;

  const ruleResult: RuleResult = {
    rule_score: ruleScore,
    rule_flags: flags,
    rule_reasons: reasons
  };

  steps.push({
    node_id: 'fraud_rules_engine',
    node_name: 'Fraud Rules Engine (Deterministic)',
    status: 'completed',
    execution_time_ms: 4,
    input: { features },
    output: { rule_result: ruleResult },
    description: `Evaluated 8 deterministic rule triggers. Rule Risk Score: ${ruleScore}/100 with ${flags.length} flags.`
  });

  // 6. AI Fraud Analyst (Agent Reasoning)
  let aiResult: AIResult;
  if (customAiOverride && typeof customAiOverride.ai_risk_score === 'number') {
    aiResult = {
      ai_risk_score: customAiOverride.ai_risk_score,
      risk_level: customAiOverride.risk_level || 'LOW',
      fraud_probability: customAiOverride.fraud_probability ?? (customAiOverride.ai_risk_score / 100),
      decision: customAiOverride.decision || 'APPROVE',
      reasons: customAiOverride.reasons || [],
      detected_patterns: customAiOverride.detected_patterns || [],
      recommended_action: customAiOverride.recommended_action || 'Approve payment',
      reasoning_summary: customAiOverride.reasoning_summary
    };
  } else {
    // Generate intelligent AI assessment based on behavioral synthesis
    let aiScore = 0;
    const aiPatterns: string[] = [];
    const aiReasons: string[] = [];

    if (multiplier >= 15) {
      aiScore += 45;
      aiPatterns.push('ACCOUNT_TAKEOVER_DRAIN');
      aiReasons.push('Severe spending spike indicative of credential compromise or account drain attempt');
    } else if (multiplier >= 5) {
      aiScore += 25;
      aiPatterns.push('UNUSUAL_VOLUME_SURGE');
      aiReasons.push(`Spending is ${multiplier}x above standard benchmark`);
    }

    if (t.foreign_request || location.unusual_location) {
      aiScore += 30;
      aiPatterns.push('CROSS_BORDER_ANOMALY');
      aiReasons.push('Cross-border request origin from non-native jurisdiction without prior travel history');
    }

    if (deviceRisk) {
      aiScore += 25;
      aiPatterns.push('UNFAMILIAR_DEVICE_SIGNATURE');
      aiReasons.push('Unrecognized device signature executing high-tier transaction');
    }

    if (paymentMethodRisk) {
      aiScore += 20;
      aiPatterns.push('IRREVERSIBLE_ASSET_TRANSFER');
      aiReasons.push('Unregistered or high-risk offshore merchant destination');
    }

    if (accountAge < 5 && amount > 20000) {
      aiScore += 30;
      aiPatterns.push('INFANT_ACCOUNT_HIGH_VELOCITY');
      aiReasons.push('New user account attempting immediate high-limit financial transfer');
    }

    if (t.raw_features?.credit_risk_score && t.raw_features.credit_risk_score < 35 && t.raw_features.credit_risk_score !== -99) {
      aiScore += 15;
      aiPatterns.push('SUBPRIME_CREDIT_ANOMALY');
      aiReasons.push('Credit risk profile deviates strongly from requested liquidity amount');
    }

    if (aiScore > 100) aiScore = 100;
    if (aiScore < 0) aiScore = 0;

    let aiRiskLevel: RiskLevel = 'LOW';
    let aiDecision: Decision = 'APPROVE';
    let aiAction = 'Approve transaction and process UPI settlement';

    if (aiScore >= 85) {
      aiRiskLevel = 'CRITICAL';
      aiDecision = 'ALERT';
      aiAction = 'Freeze transaction, lock UPI PIN session, and trigger immediate SOC fraud alert';
    } else if (aiScore >= 60) {
      aiRiskLevel = 'HIGH';
      aiDecision = 'BLOCK';
      aiAction = 'Decline payment with error UT-992 and require biometric re-authentication';
    } else if (aiScore >= 30) {
      aiRiskLevel = 'MEDIUM';
      aiDecision = 'REVIEW';
      aiAction = 'Trigger PhonePe Step-up OTP or secondary Bank In-App Approval';
    }

    const fraudProb = Math.min(0.99, Math.max(0.01, Math.round((aiScore / 100) * 100) / 100));

    aiResult = {
      ai_risk_score: aiScore,
      risk_level: aiRiskLevel,
      fraud_probability: fraudProb,
      decision: aiDecision,
      reasons: aiReasons.length ? aiReasons : ['Transaction pattern aligns with standard peer-to-peer and merchant baseline'],
      detected_patterns: aiPatterns.length ? aiPatterns : ['BENIGN_STANDARD_UPI_FLOW'],
      recommended_action: aiAction,
      reasoning_summary: `Agent evaluation concluded ${aiRiskLevel} risk profile with ${Math.round(fraudProb * 100)}% fraud likelihood.`
    };
  }

  steps.push({
    node_id: 'ai_fraud_analyst',
    node_name: 'AI Fraud Analyst Agent',
    status: 'completed',
    execution_time_ms: 18,
    input: {
      transaction: t,
      features: features,
      rule_result: ruleResult
    },
    output: { ai_result: aiResult },
    description: `Agent completed heuristic multi-signal reasoning: AI Score ${aiResult.ai_risk_score}/100, Decision=${aiResult.decision}`
  });

  // 7. Calculate Final Risk Score (Fusion: 40% Rules + 60% AI)
  let finalRiskScore = Math.round(ruleScore * 0.4 + aiResult.ai_risk_score * 0.6);
  if (finalRiskScore > 100) finalRiskScore = 100;
  if (finalRiskScore < 0) finalRiskScore = 0;

  steps.push({
    node_id: 'calc_final_score',
    node_name: 'Calculate Final Risk Score (Weighted Fusion)',
    status: 'completed',
    execution_time_ms: 3,
    input: { rule_score: ruleScore, ai_score: aiResult.ai_risk_score, formula: 'Rule(40%) + AI(60%)' },
    output: { final_risk_score: finalRiskScore },
    description: `Weighted Fusion: (${ruleScore} * 0.4) + (${aiResult.ai_risk_score} * 0.6) = ${finalRiskScore}/100`
  });

  // 8. Risk Classification & Decision Routing
  let riskLevel: RiskLevel;
  let decision: Decision;
  let status: TransactionStatus;
  let alertRequired = false;

  if (finalRiskScore <= 29) {
    riskLevel = 'LOW';
    decision = 'APPROVE';
    status = 'APPROVED';
  } else if (finalRiskScore <= 59) {
    riskLevel = 'MEDIUM';
    decision = 'REVIEW';
    status = 'REVIEW';
  } else if (finalRiskScore <= 84) {
    riskLevel = 'HIGH';
    decision = 'BLOCK';
    status = 'BLOCKED';
  } else {
    riskLevel = 'CRITICAL';
    decision = 'ALERT';
    status = 'BLOCKED';
    alertRequired = true;
  }

  // Build human-readable explanation matching n8n logic
  const explanationParts: string[] = [];
  if (features.amount_multiplier >= 5) explanationParts.push(`amount is ${features.amount_multiplier}x higher than user average`);
  if (features.device_risk) explanationParts.push('originated from an unfamiliar or high-risk device');
  if (features.location_risk) explanationParts.push('showed an unexpected geographic location anomaly');
  if (features.suspicious_frequency) explanationParts.push('triggered abnormal transaction velocity rules');
  if (features.new_account) explanationParts.push('was initiated from a newly activated account');
  if (features.payment_method_risk) explanationParts.push('targeted a high-risk irreversible settlement channel');

  const explanation = explanationParts.length
    ? `Transaction flagged because ${explanationParts.join(', ')}.`
    : 'No significant fraud indicators detected. Transaction matches user history.';

  const allReasons = Array.from(new Set([...ruleResult.rule_reasons, ...aiResult.reasons]));

  const alertMessage = alertRequired
    ? `🚨 CRITICAL FRAUD ALERT\nTransaction ID: ${t.transaction_id}\nUser ID: ${t.user_id}\nAmount: ₹${t.amount} ${t.currency}\nMerchant: ${t.merchant}\nRisk Score: ${finalRiskScore}\nFraud Probability: ${aiResult.fraud_probability}\nDetected Patterns: ${(aiResult.detected_patterns || []).join(', ')}\nReason: ${explanation}\nRecommended Action: ${aiResult.recommended_action}`
    : undefined;

  steps.push({
    node_id: 'risk_classification',
    node_name: 'Risk Classification & Route Decision',
    status: 'completed',
    execution_time_ms: 3,
    input: { final_risk_score: finalRiskScore },
    output: {
      risk_level: riskLevel,
      decision: decision,
      status: status,
      alert_required: alertRequired,
      routed_to: alertRequired ? 'Respond - BLOCKED (CRITICAL) & Discord Alert' : `Respond - ${decision} (${riskLevel})`
    },
    description: `Classified as ${riskLevel} -> Route to ${decision} [HTTP ${status === 'APPROVED' ? 200 : (status === 'REVIEW' ? 202 : 403)}]`
  });

  // 9. Log Transaction to DataTable
  steps.push({
    node_id: 'log_transaction',
    node_name: 'Log Transaction (DataTable)',
    status: 'completed',
    execution_time_ms: 4,
    input: { transaction_id: t.transaction_id, logged_at: new Date().toISOString() },
    output: { record_id: `LOG-${Date.now().toString(36)}`, stored: true },
    description: 'Transaction and security audit trail stored into permanent data store.'
  });

  // 10. Webhook Alert Dispatch (If CRITICAL)
  if (alertRequired) {
    steps.push({
      node_id: 'critical_fraud_alert',
      node_name: 'Critical Fraud Alert (Webhook/Discord)',
      status: 'completed',
      execution_time_ms: 12,
      input: {
        alert_channel: 'https://discord.com/api/webhooks/...',
        content: alertMessage
      },
      output: { delivered: true, response_code: 204 },
      description: 'Emergency SOC security alert pushed to real-time incident broadcast channel.'
    });
  }

  const totalTime = Date.now() - startTotal;

  return {
    transaction_id: t.transaction_id,
    status: status,
    decision: decision,
    risk_level: riskLevel,
    risk_score: finalRiskScore,
    rule_score: ruleScore,
    ai_risk_score: aiResult.ai_risk_score,
    fraud_probability: aiResult.fraud_probability,
    reasons: allReasons,
    fraud_explanation: explanation,
    detected_patterns: aiResult.detected_patterns,
    recommended_action: aiResult.recommended_action,
    alert_required: alertRequired,
    alert_message: alertMessage,
    processing_time_ms: totalTime,
    features: features,
    rule_result: ruleResult,
    ai_result: aiResult,
    pipeline_steps: steps,
    transaction: t,
    timestamp: new Date().toISOString()
  };
}
