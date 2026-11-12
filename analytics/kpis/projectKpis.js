// analytics/kpis/projectKpis.js — KPI formula layer for projects
const compute = (aggregated) => {
  const { active, completed, overdue, totalBudget, statusBreakdown } = aggregated;
  const total = active + completed;
  const successRate = total ? +((completed / total) * 100).toFixed(2) : 0;
  return { active, completed, overdue, totalBudget, successRate, statusBreakdown };
};
module.exports = { compute };
