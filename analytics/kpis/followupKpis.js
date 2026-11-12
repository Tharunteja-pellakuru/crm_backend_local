// analytics/kpis/followupKpis.js — KPI formula layer for followups
const compute = (aggregated) => ({
  ...aggregated,
  completionStatus: aggregated.overallRate >= 90 ? "excellent"
    : aggregated.overallRate >= 75 ? "good" : "needs_attention",
});
module.exports = { compute };
