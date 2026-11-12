// analytics/kpis/employeeKpis.js — KPI formula layer for employees
const compute = (mergedEmployees = []) => {
  if (!mergedEmployees.length) return { topPerformer: null, avgConversionRate: 0, rankings: [] };
  const avgConversionRate = +(mergedEmployees.reduce((s, e) => s + e.conversionRate, 0)
    / mergedEmployees.length).toFixed(2);
  const topPerformer = mergedEmployees[0];
  const rankings = mergedEmployees.map((e, i) => ({ rank: i + 1, ...e }));
  return { topPerformer, avgConversionRate, rankings };
};
module.exports = { compute };
