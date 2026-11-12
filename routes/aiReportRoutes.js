// routes/aiReportRoutes.js — AI Report endpoint definitions
// Note: authenticateToken is applied globally at app level in server.js
"use strict";
const express = require("express");
const router  = express.Router();

const { requireAdminRole, rateLimit }   = require("../middleware/ai/aiSecurity");
const ctrl                              = require("../controllers/aiReportController");
const { exportReport }                  = require("../controllers/aiExportController");

// All routes already authenticated globally by server.js middleware
// Additional layer: enforce Administrator role
router.use(requireAdminRole);

// Core report generation (rate limit applied to protect against excessive LLM usage)
router.post("/generate",                rateLimit, ctrl.generateReport);

// Report management
router.get("/history",                  ctrl.getHistory);
router.get("/capabilities",             ctrl.getCapabilities);
router.get("/jobs/:jobId",              ctrl.getJobStatus);
router.get("/:uuid",                    ctrl.getReport);

// Export
router.post("/:uuid/export/:format",    exportReport);

module.exports = router;
