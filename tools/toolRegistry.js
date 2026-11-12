// tools/toolRegistry.js — Central tool registry mapping report types to tools
const employeeTool = require("./employeeTool");
const revenueTool  = require("./revenueTool");
const leadTool     = require("./leadTool");
const projectTool  = require("./projectTool");
const followupTool = require("./followupTool");

// Maps each report type to the set of tools required
const CAPABILITY_TOOL_MAP = {
  MonthlySales:        [revenueTool, leadTool],
  EmployeePerformance: [employeeTool],
  ProjectHealth:       [projectTool],
  ClientPortfolio:     [revenueTool],
  RiskAssessment:      [projectTool, followupTool],
  ExecutiveSummary:    [leadTool, revenueTool, employeeTool, projectTool, followupTool],
};

/**
 * Executes all required tools for a report type and merges their outputs.
 * @param {string} reportType
 * @param {Object} filters
 * @returns {{ viewsUsed, kpisUsed, data }}
 */
const execute = async (reportType, filters = {}) => {
  const toolset = CAPABILITY_TOOL_MAP[reportType];
  if (!toolset) throw new Error(`No tool mapping found for reportType: ${reportType}`);

  const results = await Promise.all(toolset.map(t => t.run(filters)));

  return results.reduce((acc, result) => {
    acc.viewsUsed = [...new Set([...acc.viewsUsed, ...result.viewsUsed])];
    acc.kpisUsed  = [...new Set([...acc.kpisUsed,  ...result.kpisUsed])];
    acc.data      = { ...acc.data, ...result.data };
    return acc;
  }, { viewsUsed: [], kpisUsed: [], data: {} });
};

module.exports = { execute, CAPABILITY_TOOL_MAP };
