// analytics/aggregations/followupAggregations.js
const merge = (rows = [], nameMap = {}) => {
  let total = 0, completed = 0, pending = 0, overdue = 0;

  const byEmployee = rows.map(r => {
    const totalVal = Number(r.followups_total || 0);
    const completedVal = Number(r.followups_completed || 0);
    const pendingVal = Number(r.followups_pending || 0);
    const overdueVal = Number(r.followups_overdue || 0);

    total     += totalVal;
    completed += completedVal;
    pending   += pendingVal;
    overdue   += overdueVal;

    return {
      employeeId:   r.employee_id,
      displayName:  nameMap[r.employee_id] || `Employee #${r.employee_id}`,
      total:        totalVal,
      completed:    completedVal,
      pending:      pendingVal,
      overdue:      overdueVal,
      completionRate: totalVal
        ? +((completedVal / totalVal) * 100).toFixed(2)
        : 0,
    };
  });

  const overallRate = total ? +((completed / total) * 100).toFixed(2) : 0;
  return { total, completed, pending, overdue, overallRate, byEmployee };
};

module.exports = { merge };
