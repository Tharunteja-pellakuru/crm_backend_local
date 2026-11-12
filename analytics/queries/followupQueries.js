// analytics/queries/followupQueries.js — Raw queries against vw_followup_performance
const db   = require("../../config/db");
const pool = db.promise;

const getFollowupPerformance = ({ employeeId } = {}) => {
  let sql = "SELECT * FROM vw_followup_performance WHERE 1=1";
  const params = [];
  if (employeeId) { sql += " AND employee_id = ?"; params.push(employeeId); }
  return pool.query(sql, params).then(([rows]) => rows);
};

const getFollowupRecords = () => {
  const sql = `
    SELECT
      f.followup_id,
      f.uuid,
      f.followup_title,
      f.followup_description,
      DATE_FORMAT(f.followup_datetime, '%Y-%m-%d') AS followup_date,
      f.followup_mode,
      f.followup_status,
      f.followup_priority,
      f.lead_id,
      f.project_id,
      a.full_name AS created_by_name
    FROM crm_tbl_followups f
    LEFT JOIN crm_tbl_admins a ON f.created_by = a.admin_id
    ORDER BY f.followup_datetime DESC
  `;
  return pool.query(sql).then(([rows]) => rows);
};

module.exports = { getFollowupPerformance, getFollowupRecords };
