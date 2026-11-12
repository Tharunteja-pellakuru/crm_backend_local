// tools/followupTool.js — Followup semantic tool
const fupQ     = require("../analytics/queries/followupQueries");
const empQ     = require("../analytics/queries/employeeQueries");
const fupAgg   = require("../analytics/aggregations/followupAggregations");
const fupKpis  = require("../analytics/kpis/followupKpis");

const run = async (filters = {}) => {
  const [fupRows, followupRecords] = await Promise.all([
    fupQ.getFollowupPerformance(filters),
    fupQ.getFollowupRecords(),
  ]);

  const empIds  = [...new Set(fupRows.map(r => r.employee_id))];
  const nameMap = await empQ.resolveEmployeeNames(empIds);
  const followups = fupKpis.compute(fupAgg.merge(fupRows, nameMap));

  return {
    viewsUsed: ["vw_followup_performance", "crm_tbl_followups"],
    kpisUsed:  ["followups_completed", "followups_overdue", "completion_rate"],
    data:      {
      followups,
      followupRecords,
    },
  };
};

module.exports = { run };
