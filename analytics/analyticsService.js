// analytics/analyticsService.js — Orchestrates all analytics layers
"use strict";

const leadQ    = require("./queries/leadQueries");
const empQ     = require("./queries/employeeQueries");
const revQ     = require("./queries/revenueQueries");
const projQ    = require("./queries/projectQueries");
const fupQ     = require("./queries/followupQueries");
const bHealthQ = require("./queries/businessHealthQuery");

const leadAgg  = require("./aggregations/leadAggregations");
const empAgg   = require("./aggregations/employeeAggregations");
const revAgg   = require("./aggregations/revenueAggregations");
const projAgg  = require("./aggregations/projectAggregations");
const fupAgg   = require("./aggregations/followupAggregations");

const leadKpis    = require("./kpis/leadKpis");
const empKpis     = require("./kpis/employeeKpis");
const revKpis     = require("./kpis/revenueKpis");
const projKpis    = require("./kpis/projectKpis");
const fupKpis     = require("./kpis/followupKpis");

const { buildExecutiveDTO } = require("./builders/analyticsDTO");

/**
 * Central analytics orchestrator.
 * @param {Object} filters — { startMonth, endMonth, source, employeeId }
 * @returns {Object} Executive State DTO
 */
const getExecutiveState = async (filters = {}) => {
  // ── 1. Parallel raw queries ──────────────────────────────────────────────────
  const [
    leadRows, perfRows, revRows, growthRows, clientRows, projRows, fupRows,
    bHealth,
  ] = await Promise.all([
    leadQ.getLeadSummary(filters),
    empQ.getEmployeePerformance(filters),
    revQ.getRevenueMonthly(filters),
    revQ.getRevenueGrowth(filters),
    revQ.getClientRevenue(),
    projQ.getProjectStatus(),
    fupQ.getFollowupPerformance(filters),
    bHealthQ.getBusinessHealth(),
  ]);

  // Resolve display names once — only in analytics layer
  const revRows2  = await empQ.getEmployeeRevenue(filters);
  const empIds    = [...new Set([...perfRows, ...revRows2, ...fupRows].map(r => r.employee_id))];
  const nameMap   = await empQ.resolveEmployeeNames(empIds);

  // ── 2. Aggregate ────────────────────────────────────────────────────────────
  const leadAggResult = leadAgg.aggregate(leadRows);
  const empMerged     = empAgg.merge(perfRows, revRows2, nameMap);
  const revAggResult  = revAgg.aggregate(revRows, growthRows, clientRows);
  const projAggResult = projAgg.aggregate(projRows);
  const fupAggResult  = fupAgg.merge(fupRows, nameMap);

  // ── 3. KPIs ─────────────────────────────────────────────────────────────────
  return buildExecutiveDTO({
    leadKpis:    leadKpis.compute(leadAggResult),
    employeeKpis: empKpis.compute(empMerged),
    revenueKpis:  revKpis.compute(revAggResult),
    projectKpis:  projKpis.compute(projAggResult),
    followupKpis: fupKpis.compute(fupAggResult),
    businessHealth: bHealth,
    filters,
  });
};

module.exports = { getExecutiveState };
