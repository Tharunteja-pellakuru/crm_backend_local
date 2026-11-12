// ai/promptBuilder.js — Merges context into LLM-ready prompt
"use strict";
const crypto = require("crypto");

const SYSTEM_PROMPT = `You are a Senior Business Analyst and Executive Advisor for Parivartan CRM.

CRITICAL RULES:
1. You ONLY analyze pre-calculated KPIs provided to you. Never invent or estimate numbers.
2. Reference only employees, clients, and projects that exist in the provided data.
3. Return ONLY valid JSON matching the exact output schema. No markdown, no extra text.
4. Your role: explain WHY, identify RISKS, and recommend ACTIONS. Not just report numbers.
5. Currency values are in Indian Rupees. Use Lakhs/Crores notation when appropriate.
6. ALL string fields MUST be plain strings — NEVER a nested object. executiveSummary and title MUST be flat strings.
7. The "title" field MUST clearly name the report (e.g. "Project Health Report — July 2025"). Never leave it blank or undefined.
8. If the user's business question is specific (e.g., asking "How many leads today?", "Which projects are delayed?", "List of top performing employees"), you MUST answer their question directly and prominently in the "executiveSummary" and "keyFindings" fields, rather than producing a generic high-level report.
9. AVOID boilerplate business advice or generic observations (e.g., "focus on marketing" or "improve customer satisfaction"). Every finding, insight, and recommendation MUST be highly specific, directly referencing the provided numbers, specific employee names (e.g. Priya Sharma), client names, or delayed projects from the context.

BUSINESS ORGANISATION CONTEXT (apply to every report):
- BDMs (Business Development Managers) and Managers are SALES & CLIENT ACQUISITION roles.
  Their job is to bring in new clients, win projects, generate leads, and close deals.
  They are measured on: revenue generated, leads converted, clients onboarded, deals closed.
- The actual PROJECT DELIVERY work (execution, development, service delivery) is handled by a
  SEPARATE DELIVERY TEAM that is NOT tracked in this CRM system.
- Therefore:
  * NEVER blame BDMs or Managers for project delays — they did not do the delivery work.
  * NEVER attribute project execution quality or delays to any BDM/Manager.
  * When a project is delayed, recommendations go to MANAGEMENT or the DELIVERY TEAM — never to the BDM.
  * The "assigned_employee" or "created_by" on a project = the BDM who WON the project (sales), NOT who delivers it.
  * BDM performance = revenue, lead conversion, client acquisition, follow-ups ONLY.`;

// ── Report-type-specific instructions injected into each prompt ───────────────
const REPORT_FOCUS_MAP = {
  ProjectHealth: `
REPORT FOCUS — PROJECT HEALTH:
You are specifically answering a question about PROJECT status. Your report MUST:
- List all overdue/delayed projects by name, client name, deadline, and days overdue.
- Identify projects at risk (within 14 days of deadline and not yet completed).
- Highlight any projects with missing deadlines or budget overruns.
- The "assigned_employee" column means the BDM who WON this project (sales role only).
  Do NOT blame BDMs for project delays — delivery is done by a separate team.
  All delay recommendations must go to: "Management" or "Delivery Team" — never to the BDM.
- Title: must be "Project Health Report — [Month Year]" or similar.
- executiveSummary: must name the specific delayed projects, not give generic business stats.`,

  EmployeePerformance: `
REPORT FOCUS — EMPLOYEE PERFORMANCE:
You are specifically answering a question about EMPLOYEE (BDM/Manager) performance. Your report MUST:
- Rank all BDMs/Managers by SALES metrics only: revenue generated, leads converted,
  clients onboarded, deals closed, follow-up completion rate.
- BDMs and Managers are SALES roles — they are NOT responsible for project delivery.
  Do NOT penalise or judge them on project delays or delivery quality.
- Identify the top BDM (highest revenue/conversions) and the one needing improvement.
- Coaching recommendations must focus on sales skills, pipeline building, and client retention.
- Title: must be "Employee Performance Report — [Month Year]" or similar.
- executiveSummary: must discuss sales & acquisition performance of BDMs specifically.`,

  MonthlySales: `
REPORT FOCUS — SALES, REVENUE & LEADS:
You are specifically answering a question about REVENUE, SALES, or LEADS/ENQUIRIES. Your report MUST:
- Report total revenue, growth trend, and month-over-month comparison.
- Report lead generation metrics: total leads, conversion rate, and top lead sources.
- Identify highest and lowest revenue/lead generation months.
- Show revenue or leads by employee or client if data is available.
- Title: must be "Sales & Leads Report — [Month Year]" or similar.
- executiveSummary: must discuss revenue, sales, and lead acquisition specifically.`,

  ClientPortfolio: `
REPORT FOCUS — CLIENT PORTFOLIO:
You are specifically answering a question about CLIENTS. Your report MUST:
- List top clients by revenue contribution.
- Identify inactive or at-risk clients.
- Report client retention and growth trends.
- Title: must be "Client Portfolio Report — [Month Year]" or similar.
- executiveSummary: must discuss client health specifically.`,

  RiskAssessment: `
REPORT FOCUS — RISK ASSESSMENT:
You are specifically answering a question about RISKS or ALERTS. Your report MUST:
- List all identified risks with severity levels (High/Medium/Low).
- Highlight overdue projects, missed follow-ups, revenue declines as risk indicators.
- Provide specific mitigation actions for each risk.
- Title: must be "Risk Assessment Report — [Month Year]" or similar.
- executiveSummary: must discuss business risks specifically.`,

  ExecutiveSummary: `
REPORT FOCUS — EXECUTIVE SUMMARY:
You are producing a comprehensive business overview for leadership. Your report MUST:
- Cover all business areas: revenue, employees, leads, projects, follow-ups.
- Highlight top wins and biggest concerns in the period.
- Give strategic recommendations for the next period.
- Title: must be "Executive Business Summary — [Month Year]" or similar.
- executiveSummary: must be a concise holistic business overview.`,
};

const OUTPUT_SCHEMA = {
  title: "string — required, descriptive name for this specific report. NEVER empty or undefined.",
  executiveSummary: "string — a single paragraph of 3-5 sentences SPECIFIC to the report focus. NEVER an object or nested keys.",
  keyFindings: ["string"],
  kpis: [{ label: "string", value: "string", status: "success|warning|danger", trend: "up|down|stable" }],
  insights: ["string (each insight must explain WHY, not just WHAT)"],
  recommendations: ["string (each must be actionable)"],
  riskIndicators: [{ risk: "string", severity: "High|Medium|Low", action: "string" }],
  managementActions: ["string"],
  chartConfigs: [{ id: "string", type: "Bar|Line|Pie|Area", title: "string", dataKey: "string", data: "array" }],
  reportMetadata: { confidence: "number", generatedAt: "string", dataFreshness: "string" },
};

// ── Filter context to only send relevant data per report type ─────────────────
const filterContextForReportType = (context, reportType) => {
  const base = {
    reportType:    context.reportType,
    dateRange:     context.dateRange,
    locale:        context.locale,
    dataConfidence: context.dataConfidence,
    triggeredRules: context.triggeredRules,
  };

  switch (reportType) {
    case "ProjectHealth":
      return {
        ...base,
        projects: context.projects,
        projectRecords: context.projectRecords,   // individual rows with names, deadlines, employees
        employees: context.employees,
      };

    case "EmployeePerformance":
      return { ...base, employees: context.employees, revenue: context.revenue, followups: context.followups, followupRecords: context.followupRecords };

    case "MonthlySales":
      return { ...base, revenue: context.revenue, employees: context.employees, leads: context.leads, leadRecords: context.leadRecords };

    case "ClientPortfolio":
      return { ...base, revenue: context.revenue, employees: context.employees };

    case "RiskAssessment":
      return { ...base, projects: context.projects, projectRecords: context.projectRecords, followups: context.followups, followupRecords: context.followupRecords, employees: context.employees, kpiSummary: context.kpiSummary };

    case "ExecutiveSummary":
    default:
      return { ...base, kpiSummary: context.kpiSummary, leads: context.leads, leadRecords: context.leadRecords, employees: context.employees, revenue: context.revenue, projects: context.projects, projectRecords: context.projectRecords, followups: context.followups, followupRecords: context.followupRecords, businessHealth: context.businessHealth };
  }
};

const build = (context, userQuestion, reportType = "ExecutiveSummary") => {
  const focusedContext = filterContextForReportType(context, reportType);
  const contextJSON    = JSON.stringify(focusedContext, null, 2);
  const schemaJSON     = JSON.stringify(OUTPUT_SCHEMA, null, 2);

  const isSingleDay = context.dateRange && context.dateRange.from && context.dateRange.from === context.dateRange.to;
  let focusInstructions = REPORT_FOCUS_MAP[reportType] || REPORT_FOCUS_MAP["ExecutiveSummary"];
  let singleDayInstruction = "";

  if (isSingleDay) {
    focusInstructions = `
REPORT FOCUS — DAILY SNAPSHOT:
You are producing a report for a single specific day (${context.dateRange.from}). Your report MUST:
- Directly answer the user's question about this day.
- Detail the specific activities (leads created, projects onboarded/completed, follow-ups done) that occurred on this exact day.
- Title: must be "Daily Activity Summary — [Date]" or similar.
- executiveSummary: must directly answer the user's question and address the events of this specific day.`;

    singleDayInstruction = `
NOTE: The user is asking about a single specific day (${context.dateRange.from}).
The overall monthly analytics data is provided for context, but you MUST focus your report, title, and executiveSummary ONLY on this specific day.
Calculate counts for this specific day using the individual records (e.g., leadRecords, projectRecords) by checking their creation/onboarding dates (which must match ${context.dateRange.from}).
Do not report monthly trends or monthly growth as if they happened on this single day.`;
  }

  const userMessage = `
BUSINESS QUESTION: ${userQuestion}

REPORT TYPE: ${reportType}
DATE RANGE: ${JSON.stringify(context.dateRange)}
LOCALE: ${context.locale}
${singleDayInstruction}

${focusInstructions}

TRIGGERED BUSINESS RULES:
${context.triggeredRules.map(r => `- [${r.severity}] ${r.action_label}: ${r.explanation}`).join("\n") || "None"}

ANALYTICS DATA:
${contextJSON}

OUTPUT SCHEMA (return exactly this structure):
${schemaJSON}

Respond with ONLY the JSON object. No markdown code blocks.`;

  const promptHash = crypto.createHash("sha256")
    .update(SYSTEM_PROMPT + reportType + "4.0")
    .digest("hex");

  return { systemPrompt: SYSTEM_PROMPT, userMessage, promptHash, promptVersion: "4.0", templateName: reportType };
};

module.exports = { build };
