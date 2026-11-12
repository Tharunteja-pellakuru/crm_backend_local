// ai/responseValidator.js — Validates LLM JSON output against required schema
"use strict";

const REQUIRED_FIELDS = [
  "title", "executiveSummary", "keyFindings", "kpis",
  "insights", "recommendations", "riskIndicators", "managementActions",
  "chartConfigs", "reportMetadata",
];

const validate = (rawText = "") => {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error("AI response is not valid JSON"), { errorCode: "INVALID_JSON" });
  }
  const missing = REQUIRED_FIELDS.filter(f => !(f in parsed));
  if (missing.length) {
    throw Object.assign(
      new Error(`AI response missing required fields: ${missing.join(", ")}`),
      { errorCode: "SCHEMA_MISMATCH", missing }
    );
  }
  return parsed;
};

module.exports = { validate };
