// tools/revenueTool.js — Revenue semantic tool
const revQ    = require("../analytics/queries/revenueQueries");
const revAgg  = require("../analytics/aggregations/revenueAggregations");
const revKpis = require("../analytics/kpis/revenueKpis");

const run = async (filters = {}) => {
  const [revRows, growthRows, clientRows] = await Promise.all([
    revQ.getRevenueMonthly(filters),
    revQ.getRevenueGrowth(filters),
    revQ.getClientRevenue(),
  ]);

  const revenue = revKpis.compute(revAgg.aggregate(revRows, growthRows, clientRows));

  return {
    viewsUsed: ["vw_revenue_monthly", "vw_revenue_growth", "vw_client_revenue"],
    kpisUsed:  ["total_revenue", "monthly_revenue", "growth_rate_pct"],
    data:      {
      revenue,
    },
  };
};

module.exports = { run };
