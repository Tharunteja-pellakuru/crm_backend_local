// tools/employeeTool.js — Employee semantic tool
const empQ     = require("../analytics/queries/employeeQueries");
const fupQ     = require("../analytics/queries/followupQueries");
const empAgg   = require("../analytics/aggregations/employeeAggregations");
const empKpis  = require("../analytics/kpis/employeeKpis");
const fupAgg   = require("../analytics/aggregations/followupAggregations");
const fupKpis  = require("../analytics/kpis/followupKpis");

const run = async (filters = {}) => {
  const [perfRows, revRows2, fupRows] = await Promise.all([
    empQ.getEmployeePerformance(filters),
    empQ.getEmployeeRevenue(filters),
    fupQ.getFollowupPerformance(filters),
  ]);

  const empIds  = [...new Set([...perfRows, ...revRows2, ...fupRows].map(r => r.employee_id))];
  const nameMap = await empQ.resolveEmployeeNames(empIds);

  const employees = empKpis.compute(empAgg.merge(perfRows, revRows2, nameMap));
  const followups = fupKpis.compute(fupAgg.merge(fupRows, nameMap));

  return {
    viewsUsed: ["vw_employee_performance", "vw_employee_revenue", "vw_followup_performance"],
    kpisUsed:  ["conversion_rate", "projects_completed", "followups_completed", "avg_project_completion_days"],
    data:      {
      employees,
      followups,
    },
  };
};

module.exports = { run };
