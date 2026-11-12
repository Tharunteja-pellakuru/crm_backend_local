// analytics/queries/leadQueries.js — Raw query against vw_lead_summary
const db   = require("../../config/db");
const pool = db.promise;

const getLeadSummary = ({ startMonth, endMonth, source } = {}) => {
  let sql = "SELECT * FROM vw_lead_summary WHERE 1=1";
  const params = [];
  if (startMonth) { sql += " AND created_month >= ?"; params.push(startMonth); }
  if (endMonth)   { sql += " AND created_month <= ?"; params.push(endMonth); }
  if (source)     { sql += " AND source = ?";          params.push(source); }
  sql += " ORDER BY created_month DESC";
  return pool.query(sql, params).then(([rows]) => rows);
};

const getLeadRecords = () => {
  const sql = `
    SELECT
      l.lead_id,
      l.uuid,
      l.full_name,
      l.phone_number,
      l.email,
      l.lead_status,
      l.source,
      l.message,
      DATE_FORMAT(l.created_at, '%Y-%m-%d') AS created_date,
      a.full_name AS created_by_name
    FROM crm_tbl_leads l
    LEFT JOIN crm_tbl_admins a ON l.created_by = a.admin_id
    ORDER BY l.created_at DESC
  `;
  return pool.query(sql).then(([rows]) => rows);
};

module.exports = { getLeadSummary, getLeadRecords };
