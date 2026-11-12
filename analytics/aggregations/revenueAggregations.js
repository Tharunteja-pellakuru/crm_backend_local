// analytics/aggregations/revenueAggregations.js
const aggregate = (monthlyRows = [], growthRows = [], clientRows = []) => {
  const totalRevenue = monthlyRows.reduce((s, r) => s + Number(r.monthly_revenue || 0), 0);
  const latestGrowth = growthRows.length
    ? Number(growthRows[growthRows.length - 1].growth_rate_pct || 0)
    : 0;

  const topClients = clientRows
    .map(c => ({
      ...c,
      total_client_revenue: Number(c.total_client_revenue || 0)
    }))
    .sort((a, b) => b.total_client_revenue - a.total_client_revenue)
    .slice(0, 10);

  const monthlyTrend = monthlyRows.map(r => ({
    month:   r.onboarding_month,
    revenue: Number(r.monthly_revenue || 0),
  }));

  return { totalRevenue, latestGrowth, topClients, monthlyTrend };
};

module.exports = { aggregate };
