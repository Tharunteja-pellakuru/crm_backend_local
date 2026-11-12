// ai/hallucinationGuard.js — Cross-checks LLM output against computed KPIs
"use strict";

const NUMERIC_TOLERANCE = 0.30; // Allow ±30% deviation

const guard = (parsedResponse, executiveDTO) => {
  const errors = [];

  // 1. Verify each KPI value is plausible given computed inputs
  const { summary } = executiveDTO;
  const aiConvRate = _extractFirstNumeric(parsedResponse, "conversion_rate");
  if (aiConvRate !== null && Math.abs(aiConvRate - summary.overallConversionRate) / Math.max(summary.overallConversionRate, 1) > NUMERIC_TOLERANCE) {
    errors.push(`Conversion rate mismatch: AI=${aiConvRate}%, Computed=${summary.overallConversionRate}%`);
  }

  // 2. Employee name validation — must appear in known employee list
  const knownNames = (executiveDTO.employees?.rankings || []).map(e => e.displayName.toLowerCase());
  const responseText = JSON.stringify(parsedResponse).toLowerCase();
  // Flag if response mentions any name-like term not in our list (heuristic)
  // More sophisticated NER can be added later
  // For now, ensure we don't have completely empty rankings when data exists
  if (knownNames.length > 0 && (!parsedResponse.kpis || parsedResponse.kpis.length === 0)) {
    errors.push("AI returned empty KPIs despite available employee data.");
  }

  if (errors.length) {
    console.warn("[HallucinationGuard] Issues detected:", errors);
    // Attach warnings to response instead of hard rejecting
    parsedResponse._guardWarnings = errors;
  }

  return parsedResponse;
};

const _extractFirstNumeric = (obj, keyword) => {
  const str = JSON.stringify(obj);
  const kpiMatch = str.match(new RegExp(`"${keyword}"[^:]*:[^\\d]*(\\d+\\.?\\d*)`, "i"));
  return kpiMatch ? parseFloat(kpiMatch[1]) : null;
};

module.exports = { guard };
