// analytics/queries/projectQueries.js — Raw queries against project tables
const db   = require("../../config/db");
const pool = db.promise;

// Grouped view — used for aggregate KPIs
const getProjectStatus = ({ status } = {}) => {
  let sql = "SELECT * FROM vw_project_status WHERE 1=1";
  const params = [];
  if (status) { sql += " AND project_status = ?"; params.push(status); }
  return pool.query(sql, params).then(([rows]) => rows);
};

// Individual project records — used for ProjectHealth AI context
// Returns every project with name, status, deadline, overdue flag, client & employee
const getProjectRecords = () => {
  const sql = `
    SELECT
      p.project_id,
      p.project_name,
      p.project_status,
      p.project_priority,
      p.project_budget,
      DATE_FORMAT(p.onboarding_date, '%Y-%m-%d') AS onboarding_date,
      DATE_FORMAT(p.deadline_date, '%Y-%m-%d') AS deadline_date,
      CASE
        WHEN p.project_status NOT IN ('Completed','Cancelled')
             AND p.deadline_date IS NOT NULL
             AND p.deadline_date < CURDATE()
        THEN DATEDIFF(CURDATE(), p.deadline_date)
        ELSE 0
      END AS days_overdue,
      CASE
        WHEN p.project_status NOT IN ('Completed','Cancelled')
             AND p.deadline_date IS NOT NULL
             AND p.deadline_date < CURDATE()
        THEN 1 ELSE 0
      END AS is_overdue,
      DATEDIFF(p.deadline_date, CURDATE()) AS days_until_deadline,
      c.client_name,
      a.full_name AS assigned_employee
    FROM crm_tbl_projects p
    LEFT JOIN crm_tbl_clients c ON p.client_id = c.client_id
    LEFT JOIN crm_tbl_admins  a ON p.created_by = a.admin_id
    ORDER BY is_overdue DESC, days_overdue DESC, p.deadline_date ASC
  `;
  return pool.query(sql).then(([rows]) => rows);
};

module.exports = { getProjectStatus, getProjectRecords };
