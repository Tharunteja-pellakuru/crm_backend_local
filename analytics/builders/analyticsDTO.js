// analytics/builders/analyticsDTO.js
// Assembles the final Executive State DTO consumed by the AI layer
// No raw IDs, no employee names — only resolved, validated KPI data

const buildExecutiveDTO = ({
  leadKpis, employeeKpis, revenueKpis, projectKpis, followupKpis, businessHealth, filters,
}) => ({
  generatedAt: new Date().toISOString(),
  dateRange:   filters?.dateRange || {},
  dataQuality: computeDataQuality({ leadKpis, projectKpis, followupKpis }),

  summary: {
    totalLeads:           leadKpis.totalLeads,
    overallConversionRate: leadKpis.overallConversionRate,
    totalRevenue:          revenueKpis.totalRevenueFormatted,
    revenueGrowthPct:      revenueKpis.latestGrowthPct,
    growthStatus:          revenueKpis.growthStatus,
    activeProjects:        projectKpis.active,
    overdueProjects:       projectKpis.overdue,
    projectSuccessRate:    projectKpis.successRate,
    followupCompletionRate: followupKpis.overallRate,
    followupStatus:        followupKpis.completionStatus,
  },

  leads:      leadKpis,
  employees:  employeeKpis,
  revenue:    revenueKpis,
  projects:   projectKpis,
  followups:  followupKpis,
  businessHealth,
});

const computeDataQuality = ({ leadKpis, projectKpis, followupKpis }) => {
  let score = 100;
  if ((leadKpis.totalLeads    || 0) < 5)  score -= 15;
  if ((projectKpis.active     || 0) === 0) score -= 10;
  if ((followupKpis.total     || 0) < 5)  score -= 10;
  return { score: Math.max(score, 0), grade: score >= 85 ? "High" : score >= 60 ? "Medium" : "Low" };
};

module.exports = { buildExecutiveDTO };
