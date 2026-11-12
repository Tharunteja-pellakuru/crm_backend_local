// analytics/kpis/leadKpis.js — KPI formula layer for leads
const compute = (aggregated) => {
  const { totalLeads, totalConverted, sourceBreakdown, monthlyTrend } = aggregated;
  const overallConversionRate = totalLeads
    ? +((totalConverted / totalLeads) * 100).toFixed(2) : 0;
  const topSource = sourceBreakdown[0]?.source || "N/A";
  const momGrowth = monthlyTrend.length >= 2
    ? +(((monthlyTrend.at(-1).total - monthlyTrend.at(-2).total)
        / Math.max(monthlyTrend.at(-2).total, 1)) * 100).toFixed(2)
    : 0;
  return { totalLeads, totalConverted, overallConversionRate, topSource, momGrowth };
};
module.exports = { compute };
