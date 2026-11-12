// ai/promptSanitizer.js — Blocks prompt injection before sending to LLM
"use strict";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions?/i,
  /forget\s+everything/i,
  /you\s+are\s+now\s+a/i,
  /act\s+as\s+(a\s+)?(?!business\s+analyst)/i,
  /jailbreak/i,
  /system\s*prompt/i,
  /prompt\s*injection/i,
  /\bDAN\b/,
];

const sanitize = (query = "") => {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(query)) {
      throw Object.assign(new Error("Query contains disallowed instruction pattern."), {
        errorCode: "PROMPT_INJECTION_BLOCKED",
        statusCode: 400,
      });
    }
  }
  // Strip HTML tags and control characters
  return query.replace(/<[^>]*>/g, "").replace(/[\x00-\x09\x0B-\x1F\x7F]/g, "").trim();
};

module.exports = { sanitize };
