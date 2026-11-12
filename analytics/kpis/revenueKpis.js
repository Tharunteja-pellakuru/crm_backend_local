// analytics/kpis/revenueKpis.js — KPI formula layer for revenue
const compute = (aggregated, locale = "en-IN") => {
  const { totalRevenue, latestGrowth, topClients, monthlyTrend } = aggregated;

  // Format as Indian Lakhs
  const formatINR = (n) => {
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
    if (n >= 100000)   return `₹${(n / 100000).toFixed(2)} L`;
    return `₹${n.toLocaleString("en-IN")}`;
  };

  return {
    totalRevenue,
    totalRevenueFormatted: formatINR(totalRevenue),
    latestGrowthPct: latestGrowth,
    growthStatus: latestGrowth >= 5 ? "positive" : latestGrowth >= 0 ? "neutral" : "decline",
    topClients,
    monthlyTrend,
  };
};
module.exports = { compute };
