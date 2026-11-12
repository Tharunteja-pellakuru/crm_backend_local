// controllers/aiReportController.js — Main AI Report orchestrator
"use strict";

const { v4: uuidv4 }         = require("uuid");
const db                     = require("../config/db");
const pool                   = db.promise;
const { getExecutiveState }  = require("../analytics/analyticsService");
const toolRegistry           = require("../tools/toolRegistry");
const { sanitize }           = require("../ai/promptSanitizer");
const { build: buildContext} = require("../ai/contextBuilder");
const { build: buildPrompt } = require("../ai/promptBuilder");
const { call: callModel }    = require("../ai/modelRouter");
const { validate }           = require("../ai/responseValidator");
const { guard }              = require("../ai/hallucinationGuard");
const cache                  = require("../services/aiCacheService");
const jobService             = require("../services/aiJobService");

const fmt    = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtEnd = fmt;

// ── Date resolver (supports Indian Fiscal Year) ─────────────────────────────
const resolveDateRange = (question = "") => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0-indexed

  if (/today/i.test(question)) {
    return { from: fmt(now), to: fmtEnd(now) };
  }
  if (/yesterday/i.test(question)) {
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    return { from: fmt(yesterday), to: fmtEnd(yesterday) };
  }
  if (/this\s+week/i.test(question)) {
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    return { from: fmt(startOfWeek), to: fmtEnd(now) };
  }
  if (/last\s+month/i.test(question)) {
    const d = new Date(y, m - 1, 1);
    return { from: fmt(d), to: fmtEnd(new Date(y, m, 0)) };
  }
  if (/this\s+month/i.test(question)) {
    return { from: fmt(new Date(y, m, 1)), to: fmtEnd(now) };
  }
  if (/last\s+(?:financial|fiscal)\s+year/i.test(question)) {
    const fy = m >= 3 ? y - 1 : y - 2;
    return { from: `${fy}-04-01`, to: `${fy + 1}-03-31` };
  }
  if (/this\s+(?:financial|fiscal)\s+year/i.test(question)) {
    const fy = m >= 3 ? y : y - 1;
    return { from: `${fy}-04-01`, to: `${fy + 1}-03-31` };
  }
  if (/q1/i.test(question) && /financial/i.test(question)) {
    const fy = m >= 3 ? y : y - 1;
    return { from: `${fy}-04-01`, to: `${fy}-06-30` };
  }
  if (/last\s+6\s*months?/i.test(question)) {
    return { from: fmt(new Date(y, m - 6, 1)), to: fmtEnd(now) };
  }
  // Default: current month
  return { from: fmt(new Date(y, m, 1)), to: fmtEnd(now) };
};

// ── Intent -> reportType resolver ───────────────────────────────────────────
const resolveReportType = (question = "") => {
  const q = question.toLowerCase();
  if (/employee|bdm|manager|staff|team|performer|rank/i.test(q))     return "EmployeePerformance";
  if (/revenue|billing|income|sales|money|payment|lead|enquiry/i.test(q)) return "MonthlySales";
  if (/project|deliver|deadline|overdue|delay/i.test(q))             return "ProjectHealth";
  if (/client|customer|retention|organisation/i.test(q))             return "ClientPortfolio";
  if (/risk|danger|alert|overdue|warning|flag/i.test(q))             return "RiskAssessment";
  return "ExecutiveSummary";
};

// ── Business rules evaluator ─────────────────────────────────────────────────
const evaluateBusinessRules = async (executiveDTO) => {
  const [rules] = await pool.query("SELECT * FROM crm_tbl_ai_business_rules WHERE 1=1");
  const triggered = [];
  const { summary } = executiveDTO;

  const check = (ruleRow, value) => {
    const { comparison_operator: op, threshold_value: threshold } = ruleRow;
    if (op === "<"  && value <  threshold) return true;
    if (op === ">"  && value >  threshold) return true;
    if (op === ">=" && value >= threshold) return true;
    if (op === "<=" && value <= threshold) return true;
    if (op === "="  && value === threshold) return true;
    return false;
  };

  const kpiMap = {
    revenue_decline:          summary.revenueGrowthPct,
    low_conversion_rate:      summary.overallConversionRate,
    followup_completion_low:  summary.followupCompletionRate,
    overdue_projects_high:    summary.overdueProjects,
    revenue_growth_positive:  summary.revenueGrowthPct,
  };

  rules.forEach(rule => {
    const value = kpiMap[rule.rule_key];
    if (value !== undefined && check(rule, value)) triggered.push(rule);
  });

  return triggered;
};

// ── NO DATA check ─────────────────────────────────────────────────────────────
const hasData = (dto) =>
  dto.summary.totalLeads > 0 ||
  dto.summary.activeProjects > 0 ||
  dto.summary.totalRevenue !== "₹0";

// ── Generate Report (POST /api/ai-reports/generate) ──────────────────────────
const generateReport = async (req, res) => {
  const start = Date.now();
  let jobId;

  try {
    // 1. Role guard — already done by aiSecurity middleware, double-check
    if (req.user?.role !== "Administrator") {
      return res.status(403).json({ errorCode: "PERMISSION_DENIED", message: "Only Administrators can generate reports." });
    }

    const { question, reportType: reqType, filters: reqFilters = {}, outputFormat = "JSON" } = req.body;
    if (!question?.trim()) return res.status(400).json({ errorCode: "INVALID_FILTER", message: "Question is required." });

    // 2. Prompt sanitizer
    const sanitizedQuestion = sanitize(question);

    // 3. Resolve intent & dates
    const reportType = reqType || resolveReportType(sanitizedQuestion);
    const dateRange  = reqFilters.dateRange || resolveDateRange(sanitizedQuestion);

    const reportRequest = {
      requestId: uuidv4(), requestedBy: req.user.admin_id,
      tenantId: "default", timezone: "Asia/Kolkata", locale: "en-IN",
      reportType, dateRange,
      filters: { ...reqFilters, dateRange },
      outputFormat, timeout: 60, maxRows: 100,
      reportLanguage: "en",
    };

    // 4. Clarification flow — if question is too vague
    if (/^(generate|create|make|show)\s*(a\s*)?report\s*$/i.test(sanitizedQuestion.trim())) {
      return res.status(200).json({
        needsClarification: true,
        message: "Which report would you like to generate?",
        options: ["Monthly Sales", "Employee Performance", "Project Health", "Client Portfolio", "Risk Assessment"],
      });
    }

    // 5. Start job
    jobId = await jobService.create();
    await jobService.advance(jobId, "Collecting", 10);

    // 6. Check cache
    const { model_id, model } = await (async () => {
      const { getDefaultAiModelInternal } = require("./aiModelController");
      const m = await getDefaultAiModelInternal();
      return { model_id: m?.model_id || "default", model: m };
    })();

    const queryHash = cache.hashQuery(reportType, reportRequest.filters, "4.0", model_id);
    const cached    = await cache.getCached(queryHash);
    if (cached) {
      await jobService.advance(jobId, "Completed", 100);
      return res.json({ cached: true, reportId: cached.uuid, report: JSON.parse(cached.report_json) });
    }

    // 7. Tool registry execution
    const filters = { startMonth: dateRange.from?.slice(0,7), endMonth: dateRange.to?.slice(0,7) };
    await jobService.advance(jobId, "RunningAnalytics", 30);
    const { viewsUsed, kpisUsed, data } = await toolRegistry.execute(reportType, filters);

    // 8. Full executive state
    const executiveDTO = await getExecutiveState(filters);

    // 9. No-data check
    if (!hasData(executiveDTO)) {
      await jobService.advance(jobId, "Completed", 100);
      return res.status(200).json({
        errorCode: "NO_DATA",
        message: "No operational records found for this period. Try widening your date range or adding data first.",
      });
    }

    // 10. Business rules
    const triggeredRules = await evaluateBusinessRules(executiveDTO);

    // 11. Build context + prompt
    await jobService.advance(jobId, "GeneratingAI", 55);
    // Merge tool-fetched data (e.g. individual project records) into executiveDTO
    const enrichedDTO = { ...executiveDTO, ...data };
    const context      = buildContext({ executiveDTO: enrichedDTO, businessRules: triggeredRules, conversationHistory: [], reportRequest });
    const { systemPrompt, userMessage, promptHash, promptVersion } = buildPrompt(context, sanitizedQuestion, reportType);

    // 12. Call LLM
    const { text, latency } = await callModel(systemPrompt, userMessage, model);

    // 13. Validate + guard
    await jobService.advance(jobId, "BuildingReport", 80);
    let parsedResponse = validate(text);
    parsedResponse     = guard(parsedResponse, executiveDTO);

    // 14. Assign AI confidence
    const aiConfidence = parsedResponse._guardWarnings?.length ? 75 : 95;
    parsedResponse.reportMetadata = {
      ...parsedResponse.reportMetadata,
      confidence:    executiveDTO.dataQuality.score,
      aiConfidence,
      generatedAt:   new Date().toISOString(),
      dataFreshness: "Live",
    };
    delete parsedResponse._guardWarnings;

    // 15. Persist report
    const reportUuid = uuidv4();
    const reportRef  = `REP-${new Date().toISOString().slice(0,10).replace(/-/g,"")}-${Math.floor(Math.random()*9000+1000)}`;
    const genMs      = Date.now() - start;

    await pool.query(
      `INSERT INTO crm_tbl_ai_reports
         (uuid, report_ref, report_name, report_type, question, filters, report_json,
          model_used, prompt_version, system_prompt_hash, query_hash, generation_time_ms, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        reportUuid, reportRef, parsedResponse.title || reportType, reportType,
        sanitizedQuestion, JSON.stringify(reportRequest.filters),
        JSON.stringify(parsedResponse), model_id, promptVersion,
        promptHash, queryHash, genMs, req.user.admin_id,
      ]
    );

    // 16. Write audit log
    await pool.query(
      `INSERT INTO crm_tbl_ai_audit_logs
         (uuid, request_id, session_id, report_id, job_id, query_hash, question,
          views_used, kpis_used, model, latency_ms, admin_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        uuidv4(), reportRequest.requestId, "default-session", reportUuid, jobId,
        queryHash, sanitizedQuestion,
        JSON.stringify(viewsUsed), JSON.stringify(kpisUsed),
        model_id, latency, req.user.admin_id,
      ]
    );

    await jobService.advance(jobId, "Completed", 100);

    return res.status(200).json({
      reportId: reportUuid,
      reportRef,
      jobId,
      status: "Completed",
      dataConfidence:  executiveDTO.dataQuality,
      aiConfidence,
      generationTimeMs: genMs,
      report: parsedResponse,
    });

  } catch (error) {
    if (jobId) await jobService.fail(jobId, error).catch(() => {});
    console.error("[aiReportController] Error:", error);

    const statusCode = error.statusCode || 500;
    const errorCode  = error.errorCode  || "INTERNAL_ERROR";
    return res.status(statusCode).json({ errorCode, message: error.message });
  }
};

// ── Report History (GET /api/ai-reports/history) ─────────────────────────────
const getHistory = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT report_id, uuid, report_ref, report_name, report_type, report_status,
              generation_time_ms, created_at
       FROM crm_tbl_ai_reports
       WHERE created_by = ?
       ORDER BY created_at DESC LIMIT 50`,
      [req.user.admin_id]
    );
    res.json({ reports: rows });
  } catch (error) {
    res.status(500).json({ errorCode: "INTERNAL_ERROR", message: error.message });
  }
};

// ── Single Report (GET /api/ai-reports/:uuid) ─────────────────────────────────
const getReport = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM crm_tbl_ai_reports WHERE uuid = ? AND created_by = ?",
      [req.params.uuid, req.user.admin_id]
    );
    if (!rows.length) return res.status(404).json({ errorCode: "NOT_FOUND", message: "Report not found." });
    const r = rows[0];
    res.json({ ...r, report_json: JSON.parse(r.report_json) });
  } catch (error) {
    res.status(500).json({ errorCode: "INTERNAL_ERROR", message: error.message });
  }
};

// ── Job Status (GET /api/ai-reports/jobs/:jobId) ─────────────────────────────
const getJobStatus = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM crm_tbl_ai_report_jobs WHERE job_id = ?", [req.params.jobId]);
    if (!rows.length) return res.status(404).json({ errorCode: "NOT_FOUND", message: "Job not found." });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ errorCode: "INTERNAL_ERROR", message: error.message });
  }
};

// ── Get Capabilities (GET /api/ai-reports/capabilities) ──────────────────────
const getCapabilities = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM crm_tbl_ai_capabilities");
    res.json({ capabilities: rows });
  } catch (error) {
    res.status(500).json({ errorCode: "INTERNAL_ERROR", message: error.message });
  }
};

module.exports = { generateReport, getHistory, getReport, getJobStatus, getCapabilities };
