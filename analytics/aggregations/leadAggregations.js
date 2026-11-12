// analytics/aggregations/leadAggregations.js
// Merges raw lead query rows into structured aggregations

const aggregate = (rows = []) => {
  const bySource = {};
  const byMonth  = {};
  let totalLeads = 0, totalConverted = 0;

  rows.forEach(r => {
    const leadsVal = Number(r.total_leads || 0);
    const convertedVal = Number(r.converted_leads || 0);

    totalLeads     += leadsVal;
    totalConverted += convertedVal;

    // Group by source
    if (!bySource[r.source]) bySource[r.source] = { total: 0, converted: 0 };
    bySource[r.source].total     += leadsVal;
    bySource[r.source].converted += convertedVal;

    // Group by month
    if (!byMonth[r.created_month]) byMonth[r.created_month] = { total: 0, converted: 0 };
    byMonth[r.created_month].total     += leadsVal;
    byMonth[r.created_month].converted += convertedVal;
  });

  // Build sorted arrays for charts
  const sourceBreakdown = Object.entries(bySource).map(([source, d]) => ({
    source, total: d.total, converted: d.converted,
    rate: d.total ? +((d.converted / d.total) * 100).toFixed(2) : 0,
  })).sort((a, b) => b.total - a.total);

  const monthlyTrend = Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b))
    .map(([month, d]) => ({ month, total: d.total, converted: d.converted }));

  return { totalLeads, totalConverted, sourceBreakdown, monthlyTrend };
};

module.exports = { aggregate };
