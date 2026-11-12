// middleware/ai/aiSecurity.js — Security middleware for AI routes
"use strict";
const db   = require("../../config/db");
const pool = db.promise;

// 1. Role guard: only Super Admin (Administrator) can use AI reports
const requireAdminRole = (req, res, next) => {
  if (!req.user || req.user.role !== "Administrator") {
    return res.status(403).json({
      errorCode: "PERMISSION_DENIED",
      message: "Access to AI Reports is restricted to Super Administrators only.",
    });
  }
  next();
};

// 2. Rate limiter: max 30 requests per hour per admin_id
const requestCounts = new Map();

const rateLimit = (req, res, next) => {
  const key   = `ai:${req.user?.admin_id}`;
  const now   = Date.now();
  const entry = requestCounts.get(key) || { count: 0, windowStart: now };

  if (now - entry.windowStart > 3600_000) {
    entry.count       = 0;
    entry.windowStart = now;
  }
  entry.count++;
  requestCounts.set(key, entry);

  if (entry.count > 3000) {
    return res.status(429).json({
      errorCode: "RATE_LIMIT_EXCEEDED",
      message: "You have reached the maximum of 3000 AI report requests per hour.",
    });
  }
  next();
};

// 3. Capability gate: check if the requested feature is enabled in DB
const requireCapability = (capabilityKey) => async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT enabled FROM crm_tbl_ai_capabilities WHERE capability_key = ?",
      [capabilityKey]
    );
    if (!rows.length || !rows[0].enabled) {
      return res.status(403).json({
        errorCode: "CAPABILITY_DISABLED",
        message: `The '${capabilityKey}' capability is currently disabled.`,
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireAdminRole, rateLimit, requireCapability };
