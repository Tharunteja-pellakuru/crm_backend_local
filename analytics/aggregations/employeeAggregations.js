// analytics/aggregations/employeeAggregations.js
// Merges employee performance + revenue rows and injects display names

const merge = (perfRows = [], revenueRows = [], nameMap = {}) => {
  const revenueById = {};
  revenueRows.forEach(r => { revenueById[r.employee_id] = r; });

  return perfRows.map(p => ({
    employeeId:              p.employee_id,
    displayName:             nameMap[p.employee_id] || `Employee #${p.employee_id}`,
    role:                    p.role,
    leadsCreated:            p.leads_created            || 0,
    leadsConverted:          p.leads_converted          || 0,
    conversionRate:          p.conversion_rate          || 0,
    followupsCompleted:      p.followups_completed      || 0,
    projectsCompleted:       p.projects_completed       || 0,
    avgProjectDays:          p.avg_project_completion_days || 0,
    totalRevenueManaged:     revenueById[p.employee_id]?.total_revenue_managed || 0,
  })).sort((a, b) => b.leadsConverted - a.leadsConverted);
};

module.exports = { merge };
