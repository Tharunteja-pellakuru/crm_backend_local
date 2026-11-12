// ai/contextBuilder.js — Assembles structured context for the AI prompt
"use strict";

/**
 * Builds the context block passed to promptBuilder.
 * @param {Object} p.executiveDTO     — Computed analytics state (may include tool-enriched data)
 * @param {Object} p.businessRules    — Active triggered rules
 * @param {Array}  p.conversationHistory — Recent session messages (summarized)
 * @param {Object} p.reportRequest    — Original Report Request Object
 * @returns {Object} context
 */
const build = ({ executiveDTO, businessRules = [], conversationHistory = [], reportRequest }) => ({
  reportType:       reportRequest.reportType,
  dateRange:        reportRequest.dateRange,
  filters:          reportRequest.filters,
  locale:           reportRequest.locale       || "en-IN",
  dataConfidence:   executiveDTO.dataQuality,
  kpiSummary:       executiveDTO.summary,
  leads:            executiveDTO.leads,
  leadRecords:      executiveDTO.leadRecords   || null,  // individual lead rows (from leadTool)
  employees:        executiveDTO.employees,
  revenue:          executiveDTO.revenue,
  projects:         executiveDTO.projects,
  projectRecords:   executiveDTO.projectRecords || null,  // individual project rows (from projectTool)
  followups:        executiveDTO.followups,
  followupRecords:  executiveDTO.followupRecords || null, // individual followup rows (from followupTool)
  businessHealth:   executiveDTO.businessHealth,
  triggeredRules:   businessRules,
  conversationContext: conversationHistory.slice(-6), // last 6 messages only
});

module.exports = { build };
