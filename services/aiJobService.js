// services/aiJobService.js — Manages job progress lifecycle
"use strict";
const { v4: uuidv4 } = require("uuid");
const db   = require("../config/db");
const pool = db.promise;

const JOB_STATES = ["Queued","Collecting","RunningAnalytics","GeneratingAI","BuildingReport","Completed","Failed"];

const create = async () => {
  const jobId = uuidv4();
  await pool.query("INSERT INTO crm_tbl_ai_report_jobs (job_id, status, progress_percent) VALUES (?, 'Queued', 0)", [jobId]);
  return jobId;
};

const advance = async (jobId, status, progressPercent = null) => {
  const pct = progressPercent ?? (JOB_STATES.indexOf(status) / (JOB_STATES.length - 1)) * 100;
  await pool.query(
    "UPDATE crm_tbl_ai_report_jobs SET status = ?, progress_percent = ?, completed_at = IF(? IN ('Completed','Failed'), NOW(), NULL) WHERE job_id = ?",
    [status, Math.round(pct), status, jobId]
  );
};

const fail = async (jobId, error) => {
  await pool.query(
    "UPDATE crm_tbl_ai_report_jobs SET status = 'Failed', error_message = ?, completed_at = NOW() WHERE job_id = ?",
    [error?.message || String(error), jobId]
  );
};

module.exports = { create, advance, fail };
