// tools/projectTool.js — Project semantic tool
const projQ    = require("../analytics/queries/projectQueries");
const projAgg  = require("../analytics/aggregations/projectAggregations");
const projKpis = require("../analytics/kpis/projectKpis");

const run = async (filters = {}) => {
  const [projRows, projectRecords] = await Promise.all([
    projQ.getProjectStatus(),
    projQ.getProjectRecords(),
  ]);

  const projects = projKpis.compute(projAgg.aggregate(projRows));

  const overdueProjects    = projectRecords.filter(p => p.is_overdue === 1);
  const atRiskProjects     = projectRecords.filter(p => !p.is_overdue && p.days_until_deadline !== null && p.days_until_deadline <= 14 && p.project_status !== "Completed");
  const activeProjects     = projectRecords.filter(p => p.project_status === "In Progress");
  const completedProjects  = projectRecords.filter(p => p.project_status === "Completed");

  return {
    viewsUsed: ["vw_project_status", "crm_tbl_projects"],
    kpisUsed:  ["active", "completed", "overdue", "success_rate", "days_overdue", "deadline_date"],
    data: {
      projectSummaryKpis: projects,
      projectRecords: {
        all:       projectRecords,
        overdue:   overdueProjects,
        atRisk:    atRiskProjects,
        active:    activeProjects,
        completed: completedProjects,
      },
    },
  };
};

module.exports = { run };
