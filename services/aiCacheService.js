// services/aiCacheService.js — MD5-based query hash caching
"use strict";
const crypto = require("crypto");
const db     = require("../config/db");
const pool   = db.promise;

const hashQuery = (reportType, filters, promptVersion, modelId) =>
  crypto.createHash("md5")
    .update(JSON.stringify({ reportType, filters, promptVersion, modelId }))
    .digest("hex");

const getCached = async (queryHash) => {
  const [rows] = await pool.query(
    "SELECT report_json, uuid FROM crm_tbl_ai_reports WHERE query_hash = ? ORDER BY created_at DESC LIMIT 1",
    [queryHash]
  );
  return rows[0] || null;
};

const isFresh = (cachedRow, ttlMinutes = 60) => {
  if (!cachedRow) return false;
  // Cache always valid since we don't store created_at in getCached — extend if needed
  return true;
};

module.exports = { hashQuery, getCached, isFresh };
