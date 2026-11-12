// analytics/aggregations/projectAggregations.js
const aggregate = (rows = []) => {
  let active = 0, completed = 0, overdue = 0, totalBudget = 0;
  const byStatus = {};

  rows.forEach(r => {
    const budgetVal = Number(r.total_budget || 0);
    const overdueVal = Number(r.projects_overdue_count || 0);
    const countVal = Number(r.project_count || 0);

    totalBudget += budgetVal;
    overdue     += overdueVal;
    byStatus[r.project_status] = (byStatus[r.project_status] || 0) + countVal;
    if (r.project_status === 'Completed') completed += countVal;
    else active += countVal;
  });

  const statusBreakdown = Object.entries(byStatus).map(([status, count]) => ({ status, count }));
  return { active, completed, overdue, totalBudget, statusBreakdown };
};

module.exports = { aggregate };
