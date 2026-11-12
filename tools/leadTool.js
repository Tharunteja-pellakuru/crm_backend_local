// tools/leadTool.js — Lead semantic tool
const leadQ    = require("../analytics/queries/leadQueries");
const leadAgg  = require("../analytics/aggregations/leadAggregations");
const leadKpis = require("../analytics/kpis/leadKpis");

const run = async (filters = {}) => {
  const [leadRows, leadRecords] = await Promise.all([
    leadQ.getLeadSummary(filters),
    leadQ.getLeadRecords(),
  ]);

  const leads = leadKpis.compute(leadAgg.aggregate(leadRows));

  return {
    viewsUsed: ["vw_lead_summary", "crm_tbl_leads"],
    kpisUsed:  ["total_leads", "converted_leads", "conversion_rate", "source_breakdown"],
    data:      {
      leads,
      leadRecords,
    },
  };
};

module.exports = { run };
